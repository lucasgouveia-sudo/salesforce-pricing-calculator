import { LightningElement, api, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getOpportunityPricingData from '@salesforce/apex/OpportunityPricingController.getOpportunityPricingData';
import savePricingChanges from '@salesforce/apex/OpportunityPricingController.savePricingChanges';
import { BRAND_LOGO_BASE64 } from './brandLogo';

export default class PricingMarginCalculator extends LightningElement {
    _recordId;

    get brandLogoUrl() {
        return BRAND_LOGO_BASE64;
    }

    @api
    get recordId() {
        return this._recordId;
    }
    set recordId(value) {
        this._recordId = value;
        if (value) {
            this.loadData();
        }
    }

    @track isModalOpen = false;
    @track isLoading = false;
    @track isOffline = !navigator.onLine;
    @track hasLocalDraft = false;

    @track currentTab = 'simulation';

    @track quotesData = [];
    @track selectedQuoteId = '';
    @track selectedTypeFilter = 'ALL';

    // Cenários de simulação: scenario1 (Atual), scenario2 (Simulado), scenario3 (Agressivo)
    @track activeScenarioKey = 'scenario1';
    @track isComparing = false;

    @track scenarios = {
        scenario1: [],
        scenario2: [],
        scenario3: []
    };

    // Modo de visualização da Apresentação Comercial: 'edit' ou 'preview'
    @track presentationViewMode = 'edit';

    // Estado editável da Apresentação Comercial Executiva
    @track presentationState = {
        title: 'Proposta Comercial de Soluções e Serviços MV',
        validity: '15 dias corridos',
        executiveSummary: 'Apresentamos as condições comerciais estratégicas contemplando Licenciamento, Consultoria de Implantação e Manutenção contínua.',
        paymentTerms: '• Licenciamento/Manutenção: Faturamento mensal pós-implantação.\n• Consultoria/Implantação: Conforme medição dos marcos de entrega acordados.',
        notes: '• Valores com tributos inclusos conforme legislação vigente.\n• Cronograma executivo iniciado após aprovação e assinatura desta proposta.'
    };

    // Modal de Exportação / Download com link direto (Garantia contra bloqueios de popup/Locker)
    @track downloadModal = {
        isOpen: false,
        title: '',
        fileName: '',
        dataUrl: '',
        isPdf: false,
        instruction: ''
    };

    connectedCallback() {
        window.addEventListener('online', this.updateOnlineStatus.bind(this));
        window.addEventListener('offline', this.updateOnlineStatus.bind(this));
        if (this._recordId) {
            this.loadData();
        }
    }

    disconnectedCallback() {
        window.removeEventListener('online', this.updateOnlineStatus.bind(this));
        window.removeEventListener('offline', this.updateOnlineStatus.bind(this));
    }

    updateOnlineStatus() {
        this.isOffline = !navigator.onLine;
        if (!this.isOffline && this.hasLocalDraft) {
            this.showToast('Conexão Restabelecida', 'Você está online novamente. É possível sincronizar seus dados com o Salesforce.', 'info');
        }
    }

    get storageKey() {
        return `pricing_draft_${this.recordId}`;
    }

    openModal() {
        this.isModalOpen = true;
    }

    closeModal() {
        this.isModalOpen = false;
        this.isComparing = false;
    }

    handleTabSelect(event) {
        this.currentTab = event.target.value;
    }

    loadData() {
        if (!this.recordId) return;

        this.isLoading = true;
        const localDraft = localStorage.getItem(this.storageKey);

        getOpportunityPricingData({ opportunityId: this.recordId })
            .then(data => {
                this.quotesData = data || [];
                if (this.quotesData.length > 0) {
                    const syncQuote = this.quotesData.find(q => q.isSyncing);
                    this.selectedQuoteId = syncQuote ? syncQuote.quoteId : this.quotesData[0].quoteId;
                    this.initializeScenarios();

                    if (localDraft) {
                        try {
                            const parsedDraft = JSON.parse(localDraft);
                            if (parsedDraft.scenarios) {
                                this.scenarios = parsedDraft.scenarios;
                            }
                            if (parsedDraft.presentationState) {
                                this.presentationState = { ...this.presentationState, ...parsedDraft.presentationState };
                            }
                            this.hasLocalDraft = true;
                        } catch (e) {
                            console.error('Erro ao ler rascunho local:', e);
                        }
                    }
                }
                this.isLoading = false;
            })
            .catch(error => {
                console.error('Erro ao buscar dados do Salesforce:', error);
                if (localDraft) {
                    try {
                        const parsedDraft = JSON.parse(localDraft);
                        this.quotesData = parsedDraft.quotesData || [];
                        this.selectedQuoteId = parsedDraft.selectedQuoteId || '';
                        this.scenarios = parsedDraft.scenarios || {};
                        if (parsedDraft.presentationState) {
                            this.presentationState = { ...this.presentationState, ...parsedDraft.presentationState };
                        }
                        this.hasLocalDraft = true;
                        this.showToast('Modo Offline', 'Dados carregados a partir do rascunho local.', 'info');
                    } catch (e) {
                        this.showToast('Erro', 'Não foi possível carregar dados da cotação.', 'error');
                    }
                } else {
                    this.showToast('Erro', 'Não foi possível carregar as cotações da oportunidade.', 'error');
                }
                this.isLoading = false;
            });
    }

    initializeScenarios() {
        const activeQuote = this.quotesData.find(q => q.quoteId === this.selectedQuoteId);
        if (!activeQuote) return;

        const baseItems = JSON.parse(JSON.stringify(activeQuote.items || []));

        const simItems = JSON.parse(JSON.stringify(baseItems)).map(item => {
            const newDiscount = Math.min(item.discountPercent + 5, 100);
            return this.recalculateItem(item, newDiscount, null);
        });

        const aggItems = JSON.parse(JSON.stringify(baseItems)).map(item => {
            const newDiscount = Math.min(item.discountPercent + 12, 100);
            return this.recalculateItem(item, newDiscount, null);
        });

        this.scenarios = {
            scenario1: baseItems,
            scenario2: simItems,
            scenario3: aggItems
        };
    }

    // ==========================================
    // GETTERS & COMPUTED PROPERTIES
    // ==========================================

    get hasQuotes() {
        return this.quotesData && this.quotesData.length > 0;
    }

    get activeQuoteSummaryName() {
        const q = this.quotesData.find(quote => quote.quoteId === this.selectedQuoteId);
        if (q) {
            const statusLabel = q.quoteStatus ? ` [${q.quoteStatus}]` : '';
            return `${q.quoteNumber} - ${q.quoteName}${statusLabel} ${q.isSyncing ? '(Sincronizada)' : ''}`;
        }
        return 'Nenhuma cotação selecionada';
    }

    get quoteOptions() {
        return this.quotesData.map(q => {
            const statusLabel = q.quoteStatus ? ` [${q.quoteStatus}]` : '';
            return {
                label: `${q.quoteNumber} - ${q.quoteName}${statusLabel} ${q.isSyncing ? '(Sincronizada)' : ''}`,
                value: q.quoteId
            };
        });
    }

    get isScenario1() { return this.activeScenarioKey === 'scenario1'; }
    get isScenario2() { return this.activeScenarioKey === 'scenario2'; }
    get isScenario3() { return this.activeScenarioKey === 'scenario3'; }

    get activeScenarioTitle() {
        if (this.isScenario1) return 'Cenário 1 (Atual / Base)';
        if (this.isScenario2) return 'Cenário 2 (Simulado)';
        return 'Cenário 3 (Agressivo)';
    }

    get compareButtonVariant() {
        return this.isComparing ? 'brand' : 'neutral';
    }

    get currentItems() {
        return this.scenarios[this.activeScenarioKey] || [];
    }

    get activeItemsCount() {
        return this.filteredItems.length;
    }

    get typeFilterOptions() {
        return [
            { label: 'Todos os Tipos', value: 'ALL' },
            { label: 'Manutenção', value: 'Manutenção' },
            { label: 'Consultoria Implantação', value: 'Consultoria Implantação' },
            { label: 'Licenciamento', value: 'Licenciamento' }
        ];
    }

    get filteredItems() {
        const items = this.currentItems.map(item => {
            let badgeClass = 'badge-tag badge-other';
            const rt = (item.revenueType || '').toLowerCase();
            if (rt.includes('manuten')) badgeClass = 'badge-tag badge-manutencao';
            else if (rt.includes('consult') || rt.includes('implan')) badgeClass = 'badge-tag badge-consultoria';
            else if (rt.includes('licen')) badgeClass = 'badge-tag badge-licenca';

            let marginBadgeClass = 'margin-pill margin-good';
            if (item.marginPercent < 25) marginBadgeClass = 'margin-pill margin-danger';
            else if (item.marginPercent < 40) marginBadgeClass = 'margin-pill margin-warning';

            return {
                ...item,
                badgeClass,
                marginBadgeClass,
                listPriceFormatted: this.formatCurrency(item.listPrice)
            };
        });

        if (this.selectedTypeFilter === 'ALL') {
            return items;
        }
        return items.filter(it => (it.revenueType || '').toLowerCase().includes(this.selectedTypeFilter.toLowerCase()));
    }

    get activeSummary() {
        const items = this.currentItems;
        let totalRevenue = 0;
        let totalCost = 0;
        let totalList = 0;

        items.forEach(it => {
            const rev = (it.unitPrice || 0) * (it.quantity || 1);
            const cost = (it.cost || 0) * (it.quantity || 1);
            const list = (it.listPrice || 0) * (it.quantity || 1);
            totalRevenue += rev;
            totalCost += cost;
            totalList += list;
        });

        const totalMargin = totalRevenue - totalCost;
        const marginPercent = totalRevenue > 0 ? ((totalMargin / totalRevenue) * 100).toFixed(1) : '0';
        const discountAmount = totalList > totalRevenue ? totalList - totalRevenue : 0;
        const discountPercent = totalList > 0 ? ((discountAmount / totalList) * 100).toFixed(1) : '0';

        return {
            totalRevenue,
            totalCost,
            totalList,
            totalMargin,
            marginPercent,
            discountPercent,
            discountAmount,
            discountAmountFormatted: this.formatCurrency(discountAmount)
        };
    }

    get formattedTotalRevenue() {
        return this.formatCurrency(this.activeSummary.totalRevenue);
    }

    get formattedTotalListPrice() {
        return this.formatCurrency(this.activeSummary.totalList);
    }

    get formattedTotalCost() {
        return this.formatCurrency(this.activeSummary.totalCost);
    }

    get formattedTotalMargin() {
        return this.formatCurrency(this.activeSummary.totalMargin);
    }

    get marginColorClass() {
        const m = parseFloat(this.activeSummary.marginPercent);
        if (m >= 40) return 'text-success font-weight-bold';
        if (m >= 25) return 'text-warning font-weight-bold';
        return 'text-danger font-weight-bold';
    }

    get marginStatusLabel() {
        const m = parseFloat(this.activeSummary.marginPercent);
        if (m >= 40) return 'Margem Saudável (Meta atingida)';
        if (m >= 25) return 'Margem Moderada (Atenção)';
        return 'Margem Crítica (Exige aprovação)';
    }

    get scenarioComparisonList() {
        const list = [
            { key: 'scenario1', title: 'Cenário 1 (Atual / Base)' },
            { key: 'scenario2', title: 'Cenário 2 (Simulado)' },
            { key: 'scenario3', title: 'Cenário 3 (Agressivo)' }
        ];

        return list.map(sc => {
            const items = this.scenarios[sc.key] || [];
            let rev = 0, cost = 0, listVal = 0;
            items.forEach(it => {
                rev += (it.unitPrice || 0) * (it.quantity || 1);
                cost += (it.cost || 0) * (it.quantity || 1);
                listVal += (it.listPrice || 0) * (it.quantity || 1);
            });
            const margin = rev - cost;
            const marginPct = rev > 0 ? ((margin / rev) * 100).toFixed(1) : '0';
            const disc = listVal > 0 ? (((listVal - rev) / listVal) * 100).toFixed(1) : '0';

            let marginTextClass = 'text-success';
            if (parseFloat(marginPct) < 25) marginTextClass = 'text-danger';
            else if (parseFloat(marginPct) < 40) marginTextClass = 'text-warning';

            return {
                ...sc,
                revenueFormatted: this.formatCurrency(rev),
                marginFormatted: this.formatCurrency(margin),
                marginPercent: marginPct,
                discountPercent: disc,
                marginTextClass,
                cardClass: this.activeScenarioKey === sc.key ? 'scenario-box active-scenario-box' : 'scenario-box'
            };
        });
    }

    get revenueGroupSummary() {
        const items = this.currentItems;
        const groups = {};

        items.forEach(item => {
            let rType = item.revenueType || 'Licenciamento';
            if (!groups[rType]) {
                groups[rType] = {
                    type: rType,
                    listTotal: 0,
                    revenueTotal: 0,
                    itemsCount: 0
                };
            }
            const q = item.quantity || 1;
            groups[rType].listTotal += (item.listPrice || 0) * q;
            groups[rType].revenueTotal += (item.unitPrice || 0) * q;
            groups[rType].itemsCount += 1;
        });

        return Object.values(groups).map(g => {
            const discAmt = g.listTotal > g.revenueTotal ? g.listTotal - g.revenueTotal : 0;
            const discPct = g.listTotal > 0 ? ((discAmt / g.listTotal) * 100).toFixed(1) : '0';

            let badgeClass = 'badge-tag badge-other';
            const rt = (g.type || '').toLowerCase();
            if (rt.includes('manuten')) badgeClass = 'badge-tag badge-manutencao';
            else if (rt.includes('consult') || rt.includes('implan')) badgeClass = 'badge-tag badge-consultoria';
            else if (rt.includes('licen')) badgeClass = 'badge-tag badge-licenca';

            return {
                ...g,
                badgeClass,
                listFormatted: this.formatCurrency(g.listTotal),
                revenueFormatted: this.formatCurrency(g.revenueTotal),
                discountPercent: discPct
            };
        });
    }

    // ==========================================
    // INTERAÇÕES E CÁLCULOS
    // ==========================================

    handleQuoteChange(event) {
        this.selectedQuoteId = event.detail.value;
        this.initializeScenarios();
    }

    handleTypeFilterChange(event) {
        this.selectedTypeFilter = event.detail.value;
    }

    selectScenario1() { this.activeScenarioKey = 'scenario1'; }
    selectScenario2() { this.activeScenarioKey = 'scenario2'; }
    selectScenario3() { this.activeScenarioKey = 'scenario3'; }

    toggleCompareMode() {
        this.isComparing = !this.isComparing;
    }

    applySelectedScenario(event) {
        const key = event.target.dataset.key;
        if (key) {
            this.activeScenarioKey = key;
            this.isComparing = false;
            this.showToast('Cenário Ativado', `Cenário alternado com sucesso.`, 'success');
        }
    }

    recalculateItem(item, newDiscount, newUnitPrice) {
        const updated = { ...item };
        const listPrice = updated.listPrice || 0;
        const cost = updated.cost || 0;
        const qty = updated.quantity || 1;

        if (newDiscount !== null && newDiscount !== undefined) {
            updated.discountPercent = parseFloat(newDiscount) || 0;
            updated.unitPrice = Number((listPrice * (1 - (updated.discountPercent / 100))).toFixed(2));
        } else if (newUnitPrice !== null && newUnitPrice !== undefined) {
            updated.unitPrice = parseFloat(newUnitPrice) || 0;
            if (listPrice > 0) {
                const disc = ((listPrice - updated.unitPrice) / listPrice) * 100;
                updated.discountPercent = Number(Math.max(disc, 0).toFixed(2));
            }
        }

        updated.totalPrice = updated.unitPrice * qty;
        updated.totalCost = cost * qty;
        updated.totalMargin = updated.totalPrice - updated.totalCost;
        updated.marginPercent = updated.totalPrice > 0 
            ? Number(((updated.totalMargin / updated.totalPrice) * 100).toFixed(2)) 
            : 0;

        return updated;
    }

    handleItemDiscountChange(event) {
        const itemId = event.target.dataset.id;
        const discountVal = event.detail.value;
        this.updateItemInScenario(itemId, discountVal, null);
    }

    handleItemPriceChange(event) {
        const itemId = event.target.dataset.id;
        const priceVal = event.detail.value;
        this.updateItemInScenario(itemId, null, priceVal);
    }

    updateItemInScenario(itemId, discountVal, priceVal) {
        const currentList = this.scenarios[this.activeScenarioKey];
        const index = currentList.findIndex(it => it.id === itemId);
        if (index !== -1) {
            const updated = this.recalculateItem(currentList[index], discountVal, priceVal);
            currentList[index] = updated;
            this.scenarios = { ...this.scenarios, [this.activeScenarioKey]: [...currentList] };
        }
    }

    // ==========================================
    // APRESENTAÇÃO COMERCIAL: AÇÕES & EXPORTAÇÃO
    // ==========================================

    handlePresentationFieldChange(event) {
        const field = event.target.dataset.field;
        this.presentationState = {
            ...this.presentationState,
            [field]: event.target.value
        };
    }

    refreshPresentationFromCalculator() {
        this.showToast('Atualizado', 'A apresentação foi sincronizada com os números calculados do cenário ativo.', 'success');
    }

    copyProposalText() {
        const summary = this.activeSummary;
        const groupLines = this.revenueGroupSummary.map(g => 
            `  • ${g.type}: Tabela ${g.listFormatted} | Desc. ${g.discountPercent}% -> Proposto: ${g.revenueFormatted}`
        ).join('\n');

        const textToCopy = `================================================
${this.presentationState.title.toUpperCase()}
================================================
Validade da Proposta: ${this.presentationState.validity}
Cotação Referência: ${this.activeQuoteSummaryName}
Cenário Aplicado: ${this.activeScenarioTitle}

RESUMO EXECUTIVO:
${this.presentationState.executiveSummary}

------------------------------------------------
INVESTIMENTO TOTAL:
• Valor Tabela: ${this.formattedTotalListPrice}
• Desconto Comercial: ${summary.discountPercent}% (${summary.discountAmountFormatted})
• Investimento Proposto: ${this.formattedTotalRevenue}
------------------------------------------------

COMPOSIÇÃO POR LINHAS DE RECEITA:
${groupLines}

CONDIÇÕES DE FATURAMENTO:
${this.presentationState.paymentTerms}

OBSERVAÇÕES:
${this.presentationState.notes}
================================================`;

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(textToCopy)
                .then(() => {
                    this.showToast('Copiado!', 'Resumo da proposta copiado para a Área de Transferência.', 'success');
                })
                .catch(() => {
                    this.fallbackCopyText(textToCopy);
                });
        } else {
            this.fallbackCopyText(textToCopy);
        }
    }

    fallbackCopyText(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            this.showToast('Copiado!', 'Resumo da proposta copiado para a Área de Transferência.', 'success');
        } catch (err) {
            this.showToast('Aviso', 'Selecione e copie o texto manualmente.', 'warning');
        }
        document.body.removeChild(textArea);
    }

    handleCloseDownloadModal() {
        this.downloadModal = {
            isOpen: false,
            title: '',
            fileName: '',
            dataUrl: '',
            isPdf: false,
            instruction: ''
        };
    }

    // ==========================================
    // CONTROLE DE MODO DA APRESENTAÇÃO COMERCIAL
    // ==========================================

    get isPresentationEditMode() {
        return this.presentationViewMode === 'edit';
    }

    get isPresentationPreviewMode() {
        return this.presentationViewMode === 'preview';
    }

    get editModeVariant() {
        return this.presentationViewMode === 'edit' ? 'brand' : 'neutral';
    }

    get previewModeVariant() {
        return this.presentationViewMode === 'preview' ? 'brand' : 'neutral';
    }

    get currentDateFormatted() {
        return new Date().toLocaleDateString('pt-BR');
    }

    handleSetEditMode() {
        this.presentationViewMode = 'edit';
    }

    handleSetPreviewMode() {
        this.presentationViewMode = 'preview';
    }

    // ==========================================
    // EXPORTAÇÃO PDF & PROPOSTA HTML LIMPA
    // ==========================================

    handleExportPdf() {
        const htmlContent = this.generatePrintProposalHtml(true);
        const safeId = (this.recordId || 'DNexusMV').slice(0, 15);
        const fileName = `Proposta_Comercial_${safeId}.html`;

        let printOpened = false;
        try {
            const printWindow = window.open('', '_blank');
            if (printWindow && printWindow.document) {
                printWindow.document.open();
                printWindow.document.write(htmlContent);
                printWindow.document.close();
                printWindow.focus();
                printOpened = true;
            }
        } catch (e) {
            console.warn('Disparo de visualização direta bloqueado:', e);
        }

        const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);

        if (printOpened) {
            this.showToast(
                'Tela de Impressão Aberta',
                'A visualização limpa foi aberta no navegador. Selecione "Salvar como PDF".',
                'success'
            );
        } else {
            // Fallback visível caso o navegador ou Salesforce bloqueie popup
            this.downloadModal = {
                isOpen: true,
                title: 'Exportar Proposta para PDF',
                fileName: fileName,
                dataUrl: dataUrl,
                isPdf: true,
                instruction: 'O navegador impediu a abertura automática da tela de impressão. Clique no botão abaixo para abrir a proposta e salvar em PDF (Ctrl + P):'
            };
        }
    }

    handleDownloadHtml() {
        const htmlContent = this.generatePrintProposalHtml(false);
        const safeId = (this.recordId || 'DNexusMV').slice(0, 15);
        const fileName = `Proposta_Comercial_${safeId}.html`;
        const dataUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent);

        this.triggerDownloadWithDialog(
            'Baixar Proposta em HTML (.html)',
            fileName,
            dataUrl,
            false,
            'O download deve iniciar automaticamente. Caso o navegador bloqueie o disparo, utilize o botão abaixo para salvar o arquivo:'
        );
    }

    triggerDownloadWithDialog(title, fileName, dataUrl, isPdf = false, instruction = '') {
        this.downloadModal = {
            isOpen: true,
            title,
            fileName,
            dataUrl,
            isPdf,
            instruction: instruction || 'O download deve iniciar automaticamente. Caso necessário, clique no botão abaixo para salvar:'
        };

        try {
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = fileName;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            setTimeout(() => {
                document.body.removeChild(link);
            }, 500);
        } catch (e) {
            console.log('Disparo automático restrito, utilize o botão do diálogo:', e);
        }
    }

    generatePrintProposalHtml(autoPrint = true) {
        const summary = this.activeSummary || {};
        const groupRows = (this.revenueGroupSummary || []).map(g => `
            <tr>
                <td style="padding: 10px 12px; border-bottom: 1px solid #edf4f5; font-weight: 600; color: #162e3d;">
                    ${g.type} <span style="font-size: 11px; color: #5a7382; font-weight: normal;">(${g.itemsCount} itens)</span>
                </td>
                <td style="padding: 10px 12px; border-bottom: 1px solid #edf4f5; text-align: right; color: #5a7382;">
                    ${g.listFormatted}
                </td>
                <td style="padding: 10px 12px; border-bottom: 1px solid #edf4f5; text-align: right; color: #008c77; font-weight: 700;">
                    ${g.discountPercent}%
                </td>
                <td style="padding: 10px 12px; border-bottom: 1px solid #edf4f5; text-align: right; font-weight: 700; color: #214b63;">
                    ${g.revenueFormatted}
                </td>
            </tr>
        `).join('');

        const autoPrintScript = autoPrint ? `
        <script>
            window.addEventListener('load', function() {
                setTimeout(function() {
                    window.print();
                }, 350);
            });
        </script>` : '';

        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.presentationState.title || 'Proposta Comercial DNexusMV'}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            color: #162e3d;
            background: #f4f8f8;
            margin: 0;
            padding: 24px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        /* Barra de impressão discreta e flutuante */
        .no-print {
            position: fixed;
            top: 14px;
            right: 20px;
            z-index: 9999;
            background: rgba(255, 255, 255, 0.96);
            backdrop-filter: blur(8px);
            border: 1px solid #cde0e8;
            border-radius: 20px;
            padding: 5px 12px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            box-shadow: 0 2px 8px rgba(33, 75, 99, 0.08);
        }
        .btn-print {
            background-color: #214b63;
            color: #ffffff;
            border: none;
            border-radius: 14px;
            padding: 5px 12px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            transition: background 0.15s ease;
        }
        .btn-print:hover { background-color: #008c77; }
        .print-tip { font-size: 11px; color: #5a7382; }

        /* Folha da proposta executiva espelhada nas cores da marca */
        .page-sheet {
            max-width: 820px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #d8e6e4;
            border-radius: 6px;
            padding: 34px 40px;
            box-shadow: 0 2px 6px rgba(33, 75, 99, 0.04);
        }
        .doc-header {
            border-bottom: 1px solid #d8e6e4;
            padding-bottom: 14px;
            margin-bottom: 18px;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
        }
        .doc-header-left {
            display: flex;
            align-items: flex-start;
            gap: 14px;
        }
        .doc-logo {
            height: 44px;
            width: auto;
            object-fit: contain;
            display: block;
        }
        .brand-badge {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.2px;
            color: #008c77;
            text-transform: uppercase;
            margin-bottom: 3px;
        }
        .doc-title {
            font-size: 19px;
            font-weight: 700;
            color: #214b63;
            margin: 0 0 5px 0;
            line-height: 1.3;
        }
        .doc-meta {
            font-size: 11px;
            color: #5a7382;
            line-height: 1.5;
        }
        .intro-callout {
            background: #f7fafb;
            border-left: 3px solid #008c77;
            border-radius: 0 4px 4px 0;
            padding: 10px 14px;
            margin-bottom: 20px;
            font-size: 12.5px;
            line-height: 1.55;
            color: #162e3d;
            white-space: pre-line;
        }
        .kpi-grid {
            display: flex;
            gap: 12px;
            margin-bottom: 22px;
        }
        .kpi-card {
            flex: 1;
            padding: 11px 13px;
            border-radius: 6px;
            border: 1px solid #dbe6eb;
            background: #ffffff;
        }
        .kpi-card-discount {
            background: #edf7f5;
            border-color: #bfe2dc;
        }
        .kpi-card-total {
            background: #f0f5f8;
            border-color: #214b63;
            border-width: 1.5px;
        }
        .kpi-label {
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            color: #5a7382;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
        }
        .kpi-val {
            font-size: 17px;
            font-weight: 700;
            margin: 2px 0;
            color: #162e3d;
        }
        .kpi-sub {
            font-size: 10.5px;
            color: #5a7382;
        }
        .section-heading {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #214b63;
            border-bottom: 2px solid #e1ebed;
            padding-bottom: 4px;
            margin: 18px 0 8px 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        th {
            background-color: #f0f5f8;
            border-bottom: 1px solid #cde0e8;
            padding: 8px 12px;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #214b63;
            text-align: left;
        }
        .columns-grid {
            display: flex;
            gap: 14px;
            margin-bottom: 22px;
        }
        .col-box {
            flex: 1;
            background: #f0f5f8;
            border: 1px solid #cde0e8;
            border-radius: 6px;
            padding: 11px 13px;
        }
        .col-title {
            font-size: 10.5px;
            font-weight: 700;
            text-transform: uppercase;
            color: #214b63;
            margin-bottom: 5px;
        }
        .col-text {
            font-size: 12px;
            line-height: 1.5;
            color: #334d5c;
            white-space: pre-line;
        }
        .signatures-grid {
            display: flex;
            gap: 32px;
            margin-top: 28px;
            padding-top: 14px;
        }
        .sig-block {
            flex: 1;
            text-align: center;
        }
        .sig-line {
            border-top: 1px solid #cde0e8;
            margin-bottom: 4px;
        }
        .sig-name {
            font-size: 11px;
            font-weight: 600;
            color: #214b63;
        }
        .sig-role {
            font-size: 10px;
            color: #5a7382;
        }
        .doc-footer {
            margin-top: 24px;
            padding-top: 8px;
            border-top: 1px solid #e1ebed;
            font-size: 10px;
            color: #8da2ad;
            display: flex;
            justify-content: space-between;
        }
        @media print {
            .no-print { display: none !important; }
            body { background: #ffffff !important; padding: 0 !important; margin: 0 !important; }
            .page-sheet { border: none !important; box-shadow: none !important; padding: 0 !important; max-width: 100% !important; }
            @page {
                size: A4 portrait;
                margin: 12mm 15mm 12mm 15mm;
            }
        }
    </style>
</head>
<body>
    <div class="no-print">
        <button onclick="window.print()" class="btn-print">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            Imprimir / Salvar PDF
        </button>
        <span class="print-tip">Ctrl + P</span>
    </div>

    <div class="page-sheet">
        <div class="doc-header">
            <div class="doc-header-left">
                <img src="${BRAND_LOGO_BASE64}" class="doc-logo" alt="DNexusMV" />
                <div>
                    <div class="brand-badge">DNexusMV &bull; Soluções de Gestão em Saúde</div>
                    <h1 class="doc-title">${this.presentationState.title || 'Proposta Comercial'}</h1>
                    <div class="doc-meta">
                        <strong>Cotação:</strong> ${this.activeQuoteSummaryName} &nbsp;|&nbsp; 
                        <strong>Cenário:</strong> ${this.activeScenarioTitle}
                    </div>
                </div>
            </div>
            <div style="text-align: right;">
                <div class="doc-meta">
                    <strong>Validade:</strong> ${this.presentationState.validity}<br/>
                    <strong>Emissão:</strong> ${this.currentDateFormatted}
                </div>
            </div>
        </div>

        <div class="intro-callout">
            ${(this.presentationState.executiveSummary || '').replace(/\n/g, '<br/>')}
        </div>

        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Investimento Tabela</div>
                <div class="kpi-val" style="color: #5a7382;">${this.formattedTotalListPrice}</div>
                <div class="kpi-sub">Valor de referência</div>
            </div>
            <div class="kpi-card kpi-card-discount">
                <div class="kpi-label" style="color: #008c77;">Desconto Comercial</div>
                <div class="kpi-val" style="color: #008c77;">${summary.discountPercent}%</div>
                <div class="kpi-sub" style="color: #006e5d;">Economia: ${summary.discountAmountFormatted}</div>
            </div>
            <div class="kpi-card kpi-card-total">
                <div class="kpi-label" style="color: #214b63;">Investimento Proposto</div>
                <div class="kpi-val" style="color: #214b63;">${this.formattedTotalRevenue}</div>
                <div class="kpi-sub" style="color: #008c77; font-weight: 600;">Valor líquido acordado</div>
            </div>
        </div>

        <div class="section-heading">Composição por Linhas de Receita</div>
        <table>
            <thead>
                <tr>
                    <th>Linha de Receita</th>
                    <th style="text-align: right;">Valor Tabela</th>
                    <th style="text-align: right;">Desconto Negociado</th>
                    <th style="text-align: right;">Investimento Proposto</th>
                </tr>
            </thead>
            <tbody>
                ${groupRows}
            </tbody>
        </table>

        <div class="columns-grid">
            <div class="col-box">
                <div class="col-title">Condições de Pagamento &amp; Faturamento</div>
                <div class="col-text">${(this.presentationState.paymentTerms || '').replace(/\n/g, '<br/>')}</div>
            </div>
            <div class="col-box">
                <div class="col-title">Observações &amp; Próximos Passos</div>
                <div class="col-text">${(this.presentationState.notes || '').replace(/\n/g, '<br/>')}</div>
            </div>
        </div>

        <div class="signatures-grid">
            <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-name">De acordo do Cliente</div>
                <div class="sig-role">Assinatura do Responsável &bull; Data: ____/____/________</div>
            </div>
            <div class="sig-block">
                <div class="sig-line"></div>
                <div class="sig-name">DNexusMV Soluções</div>
                <div class="sig-role">Representante Comercial &bull; Data: ${this.currentDateFormatted}</div>
            </div>
        </div>

        <div class="doc-footer">
            <span>DNexusMV &bull; Proposta Comercial &bull; Cotação: ${this.activeQuoteSummaryName}</span>
            <span>Documento confidencial emitido para o cliente</span>
        </div>
    </div>
    ${autoPrintScript}
</body>
</html>`;
    }

    // ==========================================
    // RASCUNHO OFFLINE & SINCRONIZAÇÃO RESILIENTE
    // ==========================================

    handleSaveLocalDraft() {
        try {
            const draftPayload = {
                opportunityId: this.recordId,
                selectedQuoteId: this.selectedQuoteId,
                scenarios: this.scenarios,
                presentationState: this.presentationState,
                quotesData: this.quotesData,
                savedAt: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(draftPayload));
            this.hasLocalDraft = true;
            this.showToast('Rascunho Salvo Localmente', 'Preços, cenários e textos da apresentação foram salvos no dispositivo.', 'success');
        } catch (err) {
            this.showToast('Erro ao Salvar Rascunho', err.message, 'error');
        }
    }

    handleDiscardDraft() {
        localStorage.removeItem(this.storageKey);
        this.hasLocalDraft = false;
        this.initializeScenarios();
        this.showToast('Rascunho Descartado', 'Os valores originais foram restaurados.', 'info');
    }

    handleSyncWithSalesforce() {
        if (this.isOffline) {
            this.showToast('Aparelho Offline', 'Não é possível sincronizar sem conexão com a internet. O rascunho local continua mantido.', 'warning');
            return;
        }

        const itemsToUpdate = (this.currentItems || []).map(it => ({
            id: it.id,
            unitPrice: it.unitPrice,
            discountPercent: it.discountPercent
        }));

        this.isLoading = true;
        savePricingChanges({ quoteId: this.selectedQuoteId, itemsToUpdate })
            .then(() => {
                this.isLoading = false;
                localStorage.removeItem(this.storageKey);
                this.hasLocalDraft = false;
                this.showToast('Sucesso', 'Preços e descontos sincronizados com sucesso na cotação!', 'success');
                this.loadData();
            })
            .catch(error => {
                this.isLoading = false;
                const rawMsg = error.body ? error.body.message : error.message;

                // Tratamento especial e amigável para cotações bloqueadas / negadas
                if (rawMsg && (rawMsg.includes('CotacaoBloqueioEdicao') || rawMsg.toLowerCase().includes('bloque') || rawMsg.toLowerCase().includes('negad') || rawMsg.toLowerCase().includes('fechad'))) {
                    this.handleSaveLocalDraft();
                    this.showToast(
                        'Cotação Bloqueada para Alterações',
                        'Esta cotação encontra-se com bloqueio/negada no Salesforce. Suas simulações e a apresentação foram salvas com segurança no Rascunho Local para sua negociação.',
                        'warning'
                    );
                } else {
                    this.showToast('Erro na Sincronização', rawMsg, 'error');
                }
            });
    }

    formatCurrency(val) {
        if (!val && val !== 0) return 'R$ 0,00';
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}
