public with sharing class OpportunityPricingController {

    public class PricingWrapper {
        @AuraEnabled public String quoteId;
        @AuraEnabled public String quoteNumber;
        @AuraEnabled public String quoteName;
        @AuraEnabled public String quoteStatus;
        @AuraEnabled public Boolean isSyncing;
        @AuraEnabled public List<PricingLineItem> items;
    }

    public class PricingLineItem {
        @AuraEnabled public String id;
        @AuraEnabled public String productName;
        @AuraEnabled public String revenueType; // Ex: Manutenção, Consultoria Implantação, Licenciamento
        @AuraEnabled public Decimal quantity;
        @AuraEnabled public Decimal listPrice;    // Preço Tabela
        @AuraEnabled public Decimal unitPrice;    // Preço Venda Unitário
        @AuraEnabled public Decimal cost;         // Custo Unitário
        @AuraEnabled public Decimal discountPercent; // % Desconto
        @AuraEnabled public Decimal marginPercent;   // % Margem
        @AuraEnabled public Decimal totalPrice;   // Preço Total
        @AuraEnabled public Decimal totalCost;    // Custo Total
        @AuraEnabled public Decimal totalMargin;  // Margem Total ($)
    }

    /**
     * Busca dados das cotações e linhas de produtos/receitas associadas à Oportunidade.
     */
    @AuraEnabled(cacheable=true)
    public static List<PricingWrapper> getOpportunityPricingData(Id opportunityId) {
        List<PricingWrapper> result = new List<PricingWrapper>();

        try {
            List<Quote> quotes = [
                SELECT Id, Name, QuoteNumber, Status, IsSyncing,
                    (SELECT Id, LineNumber, PricebookEntry.Product2.Name,
                            Quantity, UnitPrice, ListPrice, Discount, TotalPrice, Subtotal,
                            PricebookEntry.UnitPrice, PricebookEntry.Product2.Family
                     FROM QuoteLineItems
                     ORDER BY LineNumber ASC)
                FROM Quote
                WHERE OpportunityId = :opportunityId
                ORDER BY IsSyncing DESC, CreatedDate DESC
            ];

            for (Quote q : quotes) {
                PricingWrapper pw = new PricingWrapper();
                pw.quoteId = q.Id;
                pw.quoteNumber = q.QuoteNumber;
                pw.quoteName = q.Name;
                pw.quoteStatus = q.Status;
                pw.isSyncing = q.IsSyncing;
                pw.items = new List<PricingLineItem>();

                for (QuoteLineItem qli : q.QuoteLineItems) {
                    PricingLineItem item = new PricingLineItem();
                    item.id = qli.Id;
                    item.productName = qli.PricebookEntry != null && qli.PricebookEntry.Product2 != null 
                        ? qli.PricebookEntry.Product2.Name 
                        : 'Item ' + qli.LineNumber;

                    // Mapeamento de tipo de receita
                    item.revenueType = qli.PricebookEntry != null && qli.PricebookEntry.Product2 != null && String.isNotBlank(qli.PricebookEntry.Product2.Family)
                        ? qli.PricebookEntry.Product2.Family
                        : 'Licenciamento';

                    Decimal qty = (qli.Quantity != null && qli.Quantity > 0) ? qli.Quantity : 1;
                    item.quantity = qty;

                    // Identifica Preço Tabela / Base real
                    Decimal basePrice = 0;
                    if (qli.ListPrice != null && qli.ListPrice > 0) {
                        basePrice = qli.ListPrice;
                    } else if (qli.PricebookEntry != null && qli.PricebookEntry.UnitPrice != null && qli.PricebookEntry.UnitPrice > 0) {
                        basePrice = qli.PricebookEntry.UnitPrice;
                    } else if (qli.Subtotal != null && qli.Subtotal > 0 && qty > 0) {
                        basePrice = qli.Subtotal / qty;
                    } else if (qli.UnitPrice != null && qli.UnitPrice > 0) {
                        if (qli.Discount != null && qli.Discount > 0 && qli.Discount < 100) {
                            basePrice = qli.UnitPrice / (1 - (qli.Discount / 100));
                        } else {
                            basePrice = qli.UnitPrice;
                        }
                    } else if (qli.TotalPrice != null && qli.TotalPrice > 0 && qty > 0) {
                        basePrice = qli.TotalPrice / qty;
                    }

                    // Identifica Preço Praticado
                    Decimal unitP = 0;
                    if (qli.UnitPrice != null && qli.UnitPrice > 0) {
                        unitP = qli.UnitPrice;
                    } else if (basePrice > 0) {
                        Decimal dPercent = (qli.Discount != null) ? qli.Discount : 0;
                        unitP = basePrice * (1 - (dPercent / 100));
                    }

                    // Se basePrice ainda for 0 mas unitPrice existir, assume unitPrice como base
                    if (basePrice <= 0 && unitP > 0) {
                        basePrice = unitP;
                    }

                    // Identifica Desconto Percentual
                    Decimal disc = 0;
                    if (qli.Discount != null && qli.Discount > 0) {
                        disc = qli.Discount;
                    } else if (basePrice > 0 && unitP > 0 && unitP < basePrice) {
                        disc = (((basePrice - unitP) / basePrice) * 100).setScale(2);
                    }

                    item.listPrice = basePrice.setScale(2);
                    item.unitPrice = unitP.setScale(2);
                    item.discountPercent = disc.setScale(2);

                    // Estimativa padrão de custo de 40%
                    item.cost = (item.listPrice > 0 ? item.listPrice * 0.40 : item.unitPrice * 0.40).setScale(2);

                    // Cálculos
                    item.totalPrice = (item.unitPrice * item.quantity).setScale(2);
                    item.totalCost = (item.cost * item.quantity).setScale(2);
                    item.totalMargin = (item.totalPrice - item.totalCost).setScale(2);
                    item.marginPercent = item.totalPrice > 0 
                        ? ((item.totalMargin / item.totalPrice) * 100).setScale(2) 
                        : 0;

                    pw.items.add(item);
                }

                result.add(pw);
            }
        } catch (Exception ex) {
            throw new AuraHandledException('Erro ao carregar dados de precificação: ' + ex.getMessage());
        }

        return result;
    }

    /**
     * Salva as alterações de preços e descontos de volta na cotação.
     * Trata amigavelmente bloqueios de edição, validações de status ou CotacaoBloqueioEdicaoException.
     */
    @AuraEnabled
    public static void savePricingChanges(String quoteId, List<Map<String, Object>> itemsToUpdate) {
        try {
            // Verificação prévia do status da cotação se disponível
            if (String.isNotBlank(quoteId)) {
                List<Quote> targetQuotes = [SELECT Id, Status FROM Quote WHERE Id = :quoteId LIMIT 1];
                if (!targetQuotes.isEmpty()) {
                    String st = targetQuotes[0].Status;
                    if (String.isNotBlank(st)) {
                        String stLower = st.toLowerCase();
                        if (stLower.contains('negad') || stLower.contains('bloque') || stLower.contains('fechad') || stLower.contains('cancel')) {
                            throw new AuraHandledException('Esta cotação encontra-se com status "' + st + '" (bloqueada para alterações). As alterações não puderam ser gravadas na cotação, mas permanecem salvas no seu Rascunho Local.');
                        }
                    }
                }
            }

            List<QuoteLineItem> updates = new List<QuoteLineItem>();

            for (Map<String, Object> mapItem : itemsToUpdate) {
                QuoteLineItem qli = new QuoteLineItem();
                qli.Id = (Id) mapItem.get('id');
                if (mapItem.containsKey('unitPrice')) {
                    qli.UnitPrice = Decimal.valueOf(String.valueOf(mapItem.get('unitPrice')));
                }
                if (mapItem.containsKey('discountPercent')) {
                    qli.Discount = Decimal.valueOf(String.valueOf(mapItem.get('discountPercent')));
                }
                updates.add(qli);
            }

            if (!updates.isEmpty()) {
                update updates;
            }
        } catch (DmlException dex) {
            String msg = dex.getDmlMessage(0);
            if (msg.containsIgnoreCase('CotacaoBloqueioEdicao') || msg.containsIgnoreCase('bloque') || msg.containsIgnoreCase('negad') || msg.containsIgnoreCase('locked')) {
                throw new AuraHandledException('Esta cotação está bloqueada/negada para edição no Salesforce (CotacaoBloqueioEdicao). Suas alterações continuam preservadas com segurança no Rascunho Local da calculadora.');
            }
            throw new AuraHandledException('Não foi possível gravar na cotação: ' + msg);
        } catch (AuraHandledException ahe) {
            throw ahe;
        } catch (Exception ex) {
            String msg = ex.getMessage();
            if (msg.containsIgnoreCase('CotacaoBloqueioEdicao') || msg.containsIgnoreCase('bloque') || msg.containsIgnoreCase('negad') || msg.containsIgnoreCase('locked')) {
                throw new AuraHandledException('Esta cotação está bloqueada/negada para edição no Salesforce (CotacaoBloqueioEdicao). Suas alterações continuam preservadas com segurança no Rascunho Local da calculadora.');
            }
            throw new AuraHandledException('Erro ao salvar alterações da cotação: ' + msg);
        }
    }
}
