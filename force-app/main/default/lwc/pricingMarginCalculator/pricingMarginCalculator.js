import { LightningElement, api, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getOpportunityPricingData from '@salesforce/apex/OpportunityPricingController.getOpportunityPricingData';
import savePricingChanges from '@salesforce/apex/OpportunityPricingController.savePricingChanges';
import { BRAND_LOGO_BASE64 } from './brandLogo';

const GROUPS_CONFIG = [
    {
        id: 'BASE',
        label: 'BASE DO PROJETO',
        subtitle: 'Escopo principal / obrigatório do projeto',
        badgeClass: 'group-badge group-badge-base',
        accentClass: 'group-card-base',
        borderClass: 'group-border-base',
        icon: 'standard:service_contract',
        color: '#008c77'
    },
    {
        id: 'COMPLEMENTAR',
        label: 'COMPLEMENTAR',
        subtitle: 'Produtos complementares ao escopo',
        badgeClass: 'group-badge group-badge-complementar',
        accentClass: 'group-card-complementar',
        borderClass: 'group-border-complementar',
        icon: 'standard:service_appointment',
        color: '#7e22ce'
    },
    {
        id: 'OPCIONAL',
        label: 'OPCIONAL',
        subtitle: 'Itens opcionais de negociação',
        badgeClass: 'group-badge group-badge-opcional',
        accentClass: 'group-card-opcional',
        borderClass: 'group-border-opcional',
        icon: 'standard:lead_list',
        color: '#d97706'
    }
];

const DEFAULT_MATERIALS_CONFIG = {
    // 1. Material Padrão MV (Início Obrigatório da Apresentação)
    defaultMvMaterial: {
        id: 'mv_default_institutional',
        title: 'Apresentação Institucional MV & DNexusMV - Liderança e Solidez em Saúde',
        subtitle: 'Mais de 30 anos transformando a saúde com o ecossistema líder na América Latina, certificações internacionais e soluções de ponta a ponta.',
        type: 'link',
        url: 'https://mv.com.br/pt-br/institucional',
        embedOrContent: '• 30+ Anos de Liderança: Pioneirismo absoluto no desenvolvimento de software para ambientes hospitalares de alta complexidade.\n• 3.000+ Clientes Ativos: O maior ecossistema integrado em saúde da América Latina, processando milhões de atendimentos diários.\n• Chancela HIMSS 6 e 7: Principal parceira tecnológica na conquista do nível máximo de maturidade digital hospitalar no Brasil.\n• DNexusMV Inovação: Governança operacional ágil, arquitetura em nuvem e suporte técnico consultivo com plena conformidade à LGPD e ANS.',
        order: 1,
        active: true,
        tag: 'Institucional MV'
    },
    // 2. Materiais por Vertical (Prioridade para Hospitalar e ERP Hospitalar)
    verticalMaterials: [
        {
            id: 'hospitalar',
            name: 'Hospitalar (SOUL MV)',
            verticalKey: 'hospitalar',
            title: 'Book Comercial Hospitalar SOUL MV: Solução CMEXX',
            subtitle: 'Estabilidade operacional, rastreabilidade assistencial e parametrização sob medida para rotinas hospitalares.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/hospitais',
            embedOrContent: '• Automação de Processos Hospitalares: Padronização de rotinas assistenciais e administrativas, eliminando retrabalho de digitação e mitigando erros operacionais.\n• Conformidade & Rastreabilidade: Registro auditável de movimentações, histórico confiável de dados e aderência às exigências dos órgãos fiscalizadores.\n• Disponibilidade & Atualizações Contínuas: Garantia de evolução tecnológica permanente, atualizações normativas e suporte técnico direto de fábrica.',
            badgeClass: 'badge-vertical badge-hospitalar',
            active: true,
            isCustomized: false
        },
        {
            id: 'erp_corporativo',
            name: 'ERP Hospitalar & Backoffice',
            verticalKey: 'erp_corporativo',
            title: 'ERP Hospitalar: Suprimentos, Custos & Faturamento (Contexto do Ecossistema)',
            subtitle: 'Custeio por paciente, gestão de farmácia hospitalar, rastreabilidade de OPME e conciliação de glosas.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/erp-saude',
            embedOrContent: '• Gestão Avançada de Suprimentos & OPME: Rastreabilidade unitária por lote e validade com conciliação automática de consignados.\n• Custeio Preciso por Paciente: Metodologias de absorção e ABC para identificação das margens reais de procedimentos e convênios.\n• Faturamento & Governança Fiscal: Automatização do espelho de faturamento e integração nativa com SPED e obrigações fiscais.',
            badgeClass: 'badge-vertical badge-erp',
            active: false,
            isCustomized: false
        },
        {
            id: 'telemedicina',
            name: 'Telemedicina & Cuidado Digital',
            verticalKey: 'telemedicina',
            title: 'Plataforma MV de Telemedicina & App do Paciente (Contexto do Ecossistema)',
            subtitle: 'Videoconsultas integradas ao prontuário, prescrição digital certificada ICP-Brasil e autosserviço.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/telemedicina',
            embedOrContent: '• Videoconsultas Integradas: Conexão direta dentro do prontuário eletrônico com acesso simultâneo ao histórico do paciente.\n• Prescrição Certificada ICP-Brasil: Emissão digital de receitas e atestados com QR Code validado pelo Conselho Federal de Farmácia.\n• Extensão do Cuidado: Triagem digital e aplicativo do paciente para acompanhamento contínuo e gestão de crônicos.',
            badgeClass: 'badge-vertical badge-telemedicina',
            active: false,
            isCustomized: false
        },
        {
            id: 'diagnosticos',
            name: 'Centros Diagnósticos, Clínicas & SADT',
            verticalKey: 'diagnosticos',
            title: 'Plataforma MV Clínicas & Centros Diagnósticos (Contexto do Ecossistema)',
            subtitle: 'Agendamento inteligente multicanal, laudos online, integração PACS/RIS e totem digital.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/centros-diagnosticos',
            embedOrContent: '• Agendamento Inteligente: Parâmetros automáticos de preparo e regras de convênio com mitigação de no-show.\n• Recepção Digital com Totem: Entrada ágil do paciente, confirmação biométrica e redução do tempo de espera.\n• Laudo Estruturado e PACS/RIS: Comunicação DICOM nativa, histórico comparativo e liberação imediata via portal web.',
            badgeClass: 'badge-vertical badge-diagnosticos',
            active: false,
            isCustomized: false
        },
        {
            id: 'operadoras',
            name: 'Operadoras de Planos de Saúde',
            verticalKey: 'operadoras',
            title: 'Ecossistema MV para Operadoras & Saúde Suplementar (Contexto do Ecossistema)',
            subtitle: 'Gestão de beneficiários, autorizações TISS/TUSS, auditoria médica, regulação e controle de sinistralidade.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/operadoras',
            embedOrContent: '• Autorizador Inteligente TISS/TUSS: Validação instantânea de elegibilidade e coberturas contratuais no ato do pedido.\n• Auditoria Médica de Contas: Cruzamento eletrônico entre guias e prontuários para controle rigoroso de sinistralidade e glosas.\n• Governança ANS: Geração estruturada de arquivos regulatórios obrigatórios (DIOPS, SIP, RPS e TISS).',
            badgeClass: 'badge-vertical badge-operadoras',
            active: false,
            isCustomized: false
        },
        {
            id: 'saude_publica',
            name: 'Saúde Pública & Gestão Municipal',
            verticalKey: 'saude_publica',
            title: 'Solução Integrada de Saúde Pública MV (Contexto do Ecossistema)',
            subtitle: 'Integração de UBS, ESF, UPAs, regulação de leitos, prontuário e-SUS e vigilância em saúde.',
            type: 'link',
            url: 'https://mv.com.br/pt-br/solucoes/saude-publica',
            embedOrContent: '• Prontuário Unificado do Munícipe: Conexão contínua entre Atenção Primária (UBS/ESF), UPAs e Policlínicas Especializadas.\n• Conformidade e-SUS APS: Transmissão automatizada de produção para o SISAB garantindo repasses federais do SUS.\n• Central de Regulação: Fila transparente de consultas, exames e leitos regida por estratificação de risco clínico.',
            badgeClass: 'badge-vertical badge-publica',
            active: false,
            isCustomized: false
        }
    ]
};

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

    // Estado de expansão dos 3 grupos
    @track groupExpandedState = {
        BASE: true,
        COMPLEMENTAR: true,
        OPCIONAL: true
    };

    // Controle de Drag & Drop
    @track draggedItemId = null;
    @track draggedGroupId = null;
    @track activeDropTargetGroup = null;

    // Edição inline de nome de apresentação
    @track editingItemNameId = null;
    @track tempEditingName = '';

    // Modal de Novo Produto
    @track isAddProductModalOpen = false;
    @track newProduct = {
        name: '',
        displayName: '',
        category: 'BASE',
        revenueType: 'Licenciamento',
        chargeType: 'CAPEX',
        quantity: 1,
        listPrice: 1000,
        discountPercent: 0,
        cost: 400
    };

    // Modo de visualização da Apresentação Comercial: 'edit' ou 'preview'
    @track presentationViewMode = 'edit';

    // Estado editável da Apresentação Comercial Executiva
    @track presentationState = {
        title: 'Proposta Comercial de Soluções e Serviços MV',
        validity: '15 dias corridos',
        executiveSummary: 'Apresentamos as condições comerciais estratégicas contemplando Licenciamento, Consultoria de Implantação e Manutenção contínua divididas em Base do Projeto, Itens Complementares e Opcionais de Negociação.',
        paymentTerms: '• Licenciamento/Manutenção (OPEX): Faturamento mensal recorrente pós-implantação.\n• Consultoria/Implantação (CAPEX): Conforme medição dos marcos de entrega acordados.',
        notes: '• Valores com tributos inclusos conforme legislação vigente.\n• Cronograma executivo iniciado após aprovação e assinatura desta proposta.\n• Itens Opcionais podem ser ativados individualmente conforme interesse do cliente.'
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

    // Configuração de Materiais (Padrão MV no início + Materiais por Vertical)
    @track materialsConfig = JSON.parse(JSON.stringify(DEFAULT_MATERIALS_CONFIG));
    @track isMaterialsModalOpen = false;
    @track editingVerticalId = null;
    @track tempVertical = {};
    @track isAddVerticalModalOpen = false;
    @track newVertical = {
        name: '',
        title: '',
        subtitle: '',
        url: '',
        embedOrContent: '',
        type: 'link'
    };

    connectedCallback() {
        window.addEventListener('online', this.updateOnlineStatus.bind(this));
        window.addEventListener('offline', this.updateOnlineStatus.bind(this));
        this.loadMaterialsConfig();
        if (this._recordId) {
            this.loadData();
        }
    }

    loadMaterialsConfig() {
        try {
            const priorityKeys = ['hospitalar', 'erp_corporativo', 'telemedicina', 'diagnosticos', 'operadoras', 'saude_publica'];
            const savedGlobal = localStorage.getItem('mv_materials_config_global');
            if (savedGlobal) {
                const parsed = JSON.parse(savedGlobal);
                if (parsed.defaultMvMaterial && Array.isArray(parsed.verticalMaterials)) {
                    // Ordena respeitando a ordem prioritária de soluções complementares (Hospitalar -> ERP -> etc)
                    const sortedVerticals = [...parsed.verticalMaterials].sort((a, b) => {
                        const indexA = priorityKeys.indexOf(a.id);
                        const indexB = priorityKeys.indexOf(b.id);
                        const posA = indexA === -1 ? 99 : indexA;
                        const posB = indexB === -1 ? 99 : indexB;
                        return posA - posB;
                    });
                    this.materialsConfig = {
                        ...parsed,
                        verticalMaterials: sortedVerticals
                    };
                }
            }
        } catch (e) {
            console.warn('Erro ao carregar materiais globais:', e);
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

    goToMaterialsTab() {
        this.currentTab = 'materials';
    }

    goToPresentationTab() {
        this.currentTab = 'presentation';
    }

    // ==========================================
    // CONFIGURAÇÃO DE MATERIAIS COMERCIAIS & MODAL
    // ==========================================

    handleOpenMaterialsModal() {
        this.isMaterialsModalOpen = true;
    }

    handleCloseMaterialsModal() {
        this.isMaterialsModalOpen = false;
    }

    handleSaveAndCloseMaterialsModal() {
        this.saveMaterialsConfigSilently();
        this.isMaterialsModalOpen = false;
        this.showToast('Configuração de Materiais Salva', 'Todos os materiais e anexos foram salvos com sucesso e sincronizados com a proposta.', 'success');
    }

    handleDefaultMvFieldChange(event) {
        const field = event.target.dataset.field;
        let value = event.detail.value !== undefined ? event.detail.value : event.target.value;
        if (event.target.type === 'checkbox') {
            value = event.target.checked;
        }
        this.materialsConfig = {
            ...this.materialsConfig,
            defaultMvMaterial: {
                ...this.materialsConfig.defaultMvMaterial,
                [field]: value
            }
        };
        this.saveMaterialsConfigSilently();
    }

    handleToggleDefaultMvActive() {
        const currentActive = this.materialsConfig?.defaultMvMaterial?.active !== false;
        this.materialsConfig = {
            ...this.materialsConfig,
            defaultMvMaterial: {
                ...this.materialsConfig.defaultMvMaterial,
                active: !currentActive
            }
        };
        this.saveMaterialsConfigSilently();
    }

    handleResetDefaultMvMaterial() {
        this.materialsConfig = {
            ...this.materialsConfig,
            defaultMvMaterial: JSON.parse(JSON.stringify(DEFAULT_MATERIALS_CONFIG.defaultMvMaterial))
        };
        this.saveMaterialsConfigSilently();
        this.showToast('Restaurado', 'O Material Padrão MV foi restaurado para a configuração de fábrica.', 'info');
    }

    triggerMvFileInput() {
        const input = this.template.querySelector('.mv-file-input');
        if (input) input.click();
    }

    handleMvFileUpload(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        const fileName = file.name;
        const fileSize = this.formatFileSize(file.size);

        this.materialsConfig = {
            ...this.materialsConfig,
            defaultMvMaterial: {
                ...this.materialsConfig.defaultMvMaterial,
                fileName: fileName,
                fileSize: fileSize
            }
        };
        this.saveMaterialsConfigSilently();
        this.showToast('Arquivo Vinculado', `O arquivo "${fileName}" foi vinculado à Apresentação Principal da MV.`, 'success');
    }

    handleRemoveDefaultMvFile() {
        this.materialsConfig = {
            ...this.materialsConfig,
            defaultMvMaterial: {
                ...this.materialsConfig.defaultMvMaterial,
                fileName: '',
                fileSize: ''
            }
        };
        this.saveMaterialsConfigSilently();
    }

    triggerVerticalFileInput(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const input = this.template.querySelector(`.v-file-input[data-id="${vId}"]`);
        if (input) input.click();
    }

    handleVerticalFileUpload(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const file = event.target.files && event.target.files[0];
        if (!vId || !file) return;

        const fileName = file.name;
        const fileSize = this.formatFileSize(file.size);

        const updated = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === vId) {
                return {
                    ...v,
                    fileName: fileName,
                    fileSize: fileSize,
                    isCustomized: true
                };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updated
        };
        this.saveMaterialsConfigSilently();
        this.showToast('Arquivo Vinculado', `O arquivo "${fileName}" foi vinculado à vertical selecionada.`, 'success');
    }

    handleRemoveVerticalFile(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        if (!vId) return;

        const updated = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === vId) {
                return {
                    ...v,
                    fileName: '',
                    fileSize: ''
                };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updated
        };
        this.saveMaterialsConfigSilently();
    }

    handleVerticalFieldChange(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const field = event.target.dataset.field;
        let value = event.detail.value !== undefined ? event.detail.value : event.target.value;
        if (event.target.type === 'checkbox') {
            value = event.target.checked;
        }
        if (!vId || !field) return;

        const updated = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === vId) {
                return {
                    ...v,
                    [field]: value,
                    isCustomized: true
                };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updated
        };
        this.saveMaterialsConfigSilently();
    }

    formatFileSize(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    handleToggleVerticalActive(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        if (!vId) return;

        const updatedList = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === vId) {
                return { ...v, active: !v.active };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updatedList
        };
        this.saveMaterialsConfigSilently();
    }

    handleToggleSectionById(event) {
        const sectionId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        if (!sectionId) return;

        if (sectionId === 'mv_default_institutional' || sectionId === 'defaultMvMaterial') {
            this.handleToggleDefaultMvActive();
            return;
        }

        const updatedList = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === sectionId) {
                return { ...v, active: !v.active };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updatedList
        };
        this.saveMaterialsConfigSilently();
    }

    handleStartEditVertical(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const target = (this.materialsConfig.verticalMaterials || []).find(v => v.id === vId);
        if (target) {
            this.editingVerticalId = vId;
            this.tempVertical = JSON.parse(JSON.stringify(target));
        }
    }

    handleCancelEditVertical() {
        this.editingVerticalId = null;
        this.tempVertical = {};
    }

    handleTempVerticalFieldChange(event) {
        const field = event.target.dataset.field;
        const value = event.detail.value !== undefined ? event.detail.value : event.target.value;
        this.tempVertical = {
            ...this.tempVertical,
            [field]: value
        };
    }

    handleSaveVerticalEdit() {
        if (!this.editingVerticalId) return;

        const updatedList = (this.materialsConfig.verticalMaterials || []).map(v => {
            if (v.id === this.editingVerticalId) {
                return {
                    ...this.tempVertical,
                    isCustomized: true
                };
            }
            return v;
        });

        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updatedList
        };
        this.editingVerticalId = null;
        this.tempVertical = {};
        this.saveMaterialsConfigSilently();
        this.showToast('Material da Vertical Salvo', 'O material da vertical foi atualizado com sucesso.', 'success');
    }

    handleResetVerticalMaterial(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const factory = DEFAULT_MATERIALS_CONFIG.verticalMaterials.find(v => v.id === vId);
        if (factory) {
            const updatedList = (this.materialsConfig.verticalMaterials || []).map(v => {
                if (v.id === vId) {
                    return JSON.parse(JSON.stringify(factory));
                }
                return v;
            });
            this.materialsConfig = {
                ...this.materialsConfig,
                verticalMaterials: updatedList
            };
            this.saveMaterialsConfigSilently();
            this.showToast('Vertical Restaurada', `O material da vertical "${factory.name}" foi restaurado para o padrão original.`, 'info');
        }
    }

    handleDeleteCustomVertical(event) {
        const vId = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const updatedList = (this.materialsConfig.verticalMaterials || []).filter(v => v.id !== vId);
        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: updatedList
        };
        this.saveMaterialsConfigSilently();
        this.showToast('Vertical Removida', 'A vertical personalizada foi excluída da configuração.', 'info');
    }

    handleOpenAddVerticalModal() {
        this.newVertical = {
            name: '',
            title: '',
            subtitle: '',
            url: '',
            embedOrContent: '',
            type: 'link'
        };
        this.isAddVerticalModalOpen = true;
    }

    handleCloseAddVerticalModal() {
        this.isAddVerticalModalOpen = false;
    }

    handleNewVerticalFieldChange(event) {
        const field = event.target.dataset.field;
        const value = event.detail.value !== undefined ? event.detail.value : event.target.value;
        this.newVertical = {
            ...this.newVertical,
            [field]: value
        };
    }

    handleSaveNewVertical() {
        if (!this.newVertical.name || !this.newVertical.title) {
            this.showToast('Campos Obrigatórios', 'Informe o Nome da Vertical e o Título do Material.', 'warning');
            return;
        }

        const id = 'custom_vert_' + Date.now();
        const created = {
            id,
            name: this.newVertical.name.trim(),
            verticalKey: id,
            title: this.newVertical.title.trim(),
            subtitle: (this.newVertical.subtitle || '').trim(),
            url: (this.newVertical.url || '').trim(),
            embedOrContent: (this.newVertical.embedOrContent || '').trim(),
            type: this.newVertical.type || 'link',
            badgeClass: 'badge-vertical badge-custom',
            active: true,
            isCustomized: true,
            isUserCreated: true
        };

        const list = [...(this.materialsConfig.verticalMaterials || []), created];
        this.materialsConfig = {
            ...this.materialsConfig,
            verticalMaterials: list
        };

        this.isAddVerticalModalOpen = false;
        this.saveMaterialsConfigSilently();
        this.showToast('Nova Vertical Adicionada', `A vertical "${created.name}" foi incluída na lista de materiais.`, 'success');
    }

    saveMaterialsConfigSilently() {
        try {
            localStorage.setItem('mv_materials_config_global', JSON.stringify(this.materialsConfig));
            this.saveDraftSilently();
        } catch (e) {
            console.warn('Erro ao persistir materiais:', e);
        }
    }

    handleSaveAllMaterialsConfig() {
        this.saveMaterialsConfigSilently();
        this.showToast('Configuração de Materiais Salva', 'Todos os materiais comerciais foram salvos com sucesso e aplicados à proposta.', 'success');
    }

    handleResetAllMaterialsToFactory() {
        this.materialsConfig = JSON.parse(JSON.stringify(DEFAULT_MATERIALS_CONFIG));
        this.saveMaterialsConfigSilently();
        this.showToast('Materiais Restaurados', 'Todos os materiais e verticais foram redefinidos para os padrões de fábrica da MV.', 'info');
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
                                const activeQuote = this.quotesData.find(q => q.quoteId === this.selectedQuoteId);
                                const rawQuoteItems = (activeQuote && activeQuote.items) ? activeQuote.items : [];

                                const repairedScenarios = {};
                                Object.keys(parsedDraft.scenarios).forEach(key => {
                                    repairedScenarios[key] = (parsedDraft.scenarios[key] || []).map(savedItem => {
                                        const quoteMatch = rawQuoteItems.find(qi => qi.id === savedItem.id);
                                        if (quoteMatch) {
                                            // Se o item do rascunho estiver com preço de tabela zerado, restaura da cotação real
                                            if ((!savedItem.listPrice || Number(savedItem.listPrice) <= 0) && quoteMatch.listPrice > 0) {
                                                savedItem.listPrice = quoteMatch.listPrice;
                                            }
                                            if ((!savedItem.unitPrice || Number(savedItem.unitPrice) <= 0) && quoteMatch.unitPrice > 0) {
                                                savedItem.unitPrice = quoteMatch.unitPrice;
                                            }
                                        }
                                        return this.normalizeItem(savedItem);
                                    });
                                });
                                this.scenarios = repairedScenarios;
                            }
                            if (parsedDraft.presentationState) {
                                this.presentationState = { ...this.presentationState, ...parsedDraft.presentationState };
                            }
                            if (parsedDraft.materialsConfig) {
                                this.materialsConfig = parsedDraft.materialsConfig;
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

        const baseItems = JSON.parse(JSON.stringify(activeQuote.items || [])).map(item => this.normalizeItem(item));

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

    normalizeItem(item) {
        const it = { ...item };
        if (!it.category) {
            it.category = 'BASE';
        }
        if (!it.chargeType) {
            const rt = (it.revenueType || '').toLowerCase();
            it.chargeType = (rt.includes('manuten') || rt.includes('mensal') || rt.includes('saas') || rt.includes('suporte')) ? 'OPEX' : 'CAPEX';
        }

        // Nome de exibição customizado para apresentação comercial
        const originalName = it.originalProductName || it.productName || it.name || 'Produto';
        it.originalProductName = originalName;
        it.displayName = (it.displayName !== undefined && it.displayName !== null) ? String(it.displayName) : '';
        const trimmedCustom = (it.displayName || '').trim();
        it.effectiveName = trimmedCustom ? trimmedCustom : originalName;
        it.hasCustomName = Boolean(trimmedCustom && trimmedCustom !== originalName);
        it.productName = it.effectiveName;
        it.name = it.effectiveName;

        let listPrice = (it.listPrice !== undefined && it.listPrice !== null) ? Number(it.listPrice) : 0;
        let unitPrice = (it.unitPrice !== undefined && it.unitPrice !== null) ? Number(it.unitPrice) : 0;
        let disc = (it.discountPercent !== undefined && it.discountPercent !== null) ? Number(it.discountPercent) : 0;
        const qty = (it.quantity !== undefined && it.quantity !== null && Number(it.quantity) > 0) ? Number(it.quantity) : 1;

        // Se listPrice for 0 mas unitPrice existir, recupera o preço de tabela base
        if (listPrice <= 0 && unitPrice > 0) {
            if (disc > 0 && disc < 100) {
                listPrice = Number((unitPrice / (1 - (disc / 100))).toFixed(2));
            } else {
                listPrice = unitPrice;
            }
        }

        // Se unitPrice for 0 mas listPrice > 0, calcula unitPrice
        if (unitPrice <= 0 && listPrice > 0) {
            unitPrice = Number((listPrice * (1 - (disc / 100))).toFixed(2));
        }

        // Se discountPercent for 0 mas unitPrice < listPrice, calcula o desconto percentual
        if (disc === 0 && listPrice > 0 && unitPrice > 0 && unitPrice < listPrice) {
            disc = Number((((listPrice - unitPrice) / listPrice) * 100).toFixed(2));
        }

        it.listPrice = listPrice;
        it.unitPrice = unitPrice;
        it.discountPercent = disc;
        it.quantity = qty;

        const cost = (it.cost !== undefined && it.cost !== null && Number(it.cost) > 0)
            ? Number(it.cost)
            : Number(((listPrice > 0 ? listPrice : unitPrice) * 0.40).toFixed(2));
        it.cost = cost;

        it.totalPrice = Number((it.unitPrice * qty).toFixed(2));
        it.totalCost = Number((cost * qty).toFixed(2));
        it.totalMargin = Number((it.totalPrice - it.totalCost).toFixed(2));
        it.marginPercent = it.totalPrice > 0 ? Number(((it.totalMargin / it.totalPrice) * 100).toFixed(2)) : 0;
        return it;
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

    get categoryOptions() {
        return [
            { label: 'Base do Projeto', value: 'BASE' },
            { label: 'Complementar', value: 'COMPLEMENTAR' },
            { label: 'Opcional', value: 'OPCIONAL' }
        ];
    }

    get revenueTypeOptions() {
        return [
            { label: 'Licenciamento', value: 'Licenciamento' },
            { label: 'Consultoria Implantação', value: 'Consultoria Implantação' },
            { label: 'Manutenção', value: 'Manutenção' },
            { label: 'Serviços & Suporte', value: 'Serviços & Suporte' }
        ];
    }

    get chargeTypeOptions() {
        return [
            { label: 'CAPEX (Investimento Único)', value: 'CAPEX' },
            { label: 'OPEX (Mensal Recorrente)', value: 'OPEX' }
        ];
    }

    get materialTypeOptions() {
        return [
            { label: 'Link / URL Externa (Apresentação, PDF, Drive)', value: 'link' },
            { label: 'Conteúdo Textual / Resumo Executivo', value: 'content' }
        ];
    }

    get isMaterialsTab() {
        return this.currentTab === 'materials';
    }

    get defaultMvMaterial() {
        return this.materialsConfig?.defaultMvMaterial || DEFAULT_MATERIALS_CONFIG.defaultMvMaterial;
    }

    get mvMaterialPillClass() {
        const active = this.materialsConfig?.defaultMvMaterial?.active !== false;
        return `material-pill-btn ${active ? 'is-pill-active' : 'is-pill-inactive'}`;
    }

    get mvMaterialPillIcon() {
        const active = this.materialsConfig?.defaultMvMaterial?.active !== false;
        return active ? 'utility:check' : 'utility:add';
    }

    get mvFileButtonLabel() {
        return this.materialsConfig?.defaultMvMaterial?.fileName ? 'Trocar Anexo' : 'Anexar Arquivo';
    }

    get hasMvFile() {
        return Boolean(this.materialsConfig?.defaultMvMaterial?.fileName);
    }

    get activeMaterialsCount() {
        return (this.activeMaterialsForPresentation || []).length;
    }

    get verticalMaterialsList() {
        const list = this.materialsConfig?.verticalMaterials || DEFAULT_MATERIALS_CONFIG.verticalMaterials;
        return list.map(v => {
            const isEditing = this.editingVerticalId === v.id;
            return {
                ...v,
                isEditing,
                cardClass: `vertical-card ${v.active ? 'is-active' : 'is-inactive'}`,
                toggleLabel: v.active ? 'Ativo na Proposta' : 'Inativo',
                toggleVariant: v.active ? 'brand' : 'neutral',
                badgeText: v.name,
                hasUrl: Boolean(v.url),
                hasFile: Boolean(v.fileName),
                fileButtonLabel: v.fileName ? 'Trocar Anexo' : 'Anexar Arquivo',
                pillClass: `material-pill-btn ${v.active ? 'is-pill-active' : 'is-pill-inactive'}`,
                pillIcon: v.active ? 'utility:check' : 'utility:add'
            };
        });
    }

    get presentationSectionsControlList() {
        const sections = [];
        const def = this.materialsConfig?.defaultMvMaterial;
        const isDefActive = def?.active !== false;

        sections.push({
            id: def?.id || 'mv_default_institutional',
            name: 'Apresentação Institucional MV',
            shortLabel: 'Institucional MV',
            title: def?.title || 'Apresentação Institucional MV',
            active: isDefActive,
            chipClass: `section-toggle-chip ${isDefActive ? 'is-chip-active' : 'is-chip-inactive'}`,
            buttonVariant: isDefActive ? 'brand' : 'neutral',
            buttonLabel: isDefActive ? 'Incluído (Ativo)' : 'Oculto (Inativo)',
            buttonIcon: isDefActive ? 'utility:check' : 'utility:add',
            isMvStandard: true
        });

        const verticals = this.materialsConfig?.verticalMaterials || DEFAULT_MATERIALS_CONFIG.verticalMaterials;
        verticals.forEach(v => {
            const isActive = v.active === true;
            sections.push({
                id: v.id,
                name: v.name,
                shortLabel: v.name,
                title: v.title,
                active: isActive,
                chipClass: `section-toggle-chip ${isActive ? 'is-chip-active' : 'is-chip-inactive'}`,
                buttonVariant: isActive ? 'brand' : 'neutral',
                buttonLabel: isActive ? 'Incluído (Ativo)' : 'Oculto (Inativo)',
                buttonIcon: isActive ? 'utility:check' : 'utility:add',
                isMvStandard: false
            });
        });

        return sections;
    }

    _parseMaterialPillars(content) {
        if (!content) return [];
        const lines = content.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const iconList = [
            'utility:shield',
            'utility:chart',
            'utility:standard_objects',
            'utility:layers',
            'utility:favorite',
            'utility:approval'
        ];
        return lines.map((line, idx) => {
            let clean = line.replace(/^[•\-\*]\s*/, '').trim();
            let title = '';
            let desc = clean;
            if (clean.includes(':')) {
                const parts = clean.split(':');
                title = parts[0].trim();
                desc = parts.slice(1).join(':').trim();
            } else {
                title = `Destaque ${idx + 1}`;
            }
            return {
                id: `pillar_${idx}`,
                index: idx + 1,
                title,
                desc,
                iconName: iconList[idx % iconList.length]
            };
        });
    }

    _getVerticalScopeDetails(verticalKey, isMvStandard) {
        const items = this.currentItems || [];
        if (isMvStandard) {
            const totalCapex = this.activeSummary?.contractedCapexFormatted || 'R$ 0,00';
            const totalOpex = this.activeSummary?.contractedOpexFormatted || 'R$ 0,00';
            return {
                hasProducts: false,
                isInstitutional: true,
                showFinancials: true,
                badgeScope: 'Abertura Institucional & Ecossistema MV',
                badgeScopeClass: 'badge-scope-inst',
                itemsCount: items.length,
                capexFormatted: totalCapex,
                opexFormatted: totalOpex,
                summaryNote: 'Fundação sólida com governança, segurança em nuvem e ecossistema integrado para a saúde.',
                highlightText: `${items.length} produto(s) no escopo geral da proposta`
            };
        }

        const key = (verticalKey || '').toLowerCase();
        const matchedItems = items.filter(it => {
            const text = `${it.effectiveName || ''} ${it.name || ''} ${it.originalProductName || ''}`.toLowerCase();
            if (key === 'hospitalar') {
                return text.includes('cmexx') || text.includes('soul') || text.includes('hospital') || text.includes('leito') || text.includes('pep') || text.includes('clinico') || text.includes('assistencial');
            }
            if (key === 'erp_corporativo') {
                return text.includes('erp') || text.includes('suprimento') || text.includes('faturamento') || text.includes('custo') || text.includes('financeiro') || text.includes('backoffice') || text.includes('fiscal') || text.includes('estoque');
            }
            if (key === 'telemedicina') {
                return text.includes('telemedicina') || text.includes('teleconsulta') || text.includes('prescrição') || text.includes('paciente');
            }
            if (key === 'diagnosticos') {
                return text.includes('diagnostico') || text.includes('sadt') || text.includes('pacs') || text.includes('ris') || text.includes('laudo') || text.includes('laboratorio');
            }
            if (key === 'operadoras') {
                return text.includes('operadora') || text.includes('tiss') || text.includes('tuss') || text.includes('autorizador') || text.includes('regulação');
            }
            if (key === 'saude_publica') {
                return text.includes('publica') || text.includes('sus') || text.includes('ubs') || text.includes('municip');
            }
            return false;
        });

        const hasProducts = matchedItems.length > 0;
        let capex = 0;
        let opex = 0;
        matchedItems.forEach(it => {
            const price = Number(it.totalPrice || 0);
            if (it.isOpex) {
                opex += price;
            } else {
                capex += price;
            }
        });

        const itemNames = matchedItems.map(it => it.effectiveName || it.name).slice(0, 4);

        return {
            hasProducts,
            isInstitutional: false,
            showFinancials: hasProducts,
            badgeScope: hasProducts ? 'Escopo Contratado na Proposta' : 'Contexto do Ecossistema / Expansão Futura',
            badgeScopeClass: hasProducts ? 'badge-scope-contracted' : 'badge-scope-context',
            itemsCount: matchedItems.length,
            capexFormatted: this.formatCurrency(capex),
            opexFormatted: this.formatCurrency(opex) + (opex > 0 ? '/mês' : ''),
            itemNames: itemNames.join(', '),
            summaryNote: hasProducts 
                ? `Módulos orçados na proposta: ${itemNames.join(', ')}.`
                : 'Módulos estratégicos do ecossistema disponíveis para ativação complementar sem impacto financeiro imediato.',
            highlightText: hasProducts ? `${matchedItems.length} módulo(s) orçado(s)` : 'Solução complementar'
        };
    }

    get activeMaterialsForPresentation() {
        const rawList = [];
        const def = this.materialsConfig?.defaultMvMaterial;
        if (def && def.active !== false) {
            rawList.push({
                ...def,
                verticalKey: 'institucional',
                isMvStandard: true,
                badgeClass: 'badge-mv-standard',
                badgeText: 'Institucional MV',
                hasFile: Boolean(def.fileName),
                hasUrl: Boolean(def.url),
                hasContent: Boolean(def.embedOrContent)
            });
        }

        const verticals = this.materialsConfig?.verticalMaterials || [];
        verticals.filter(v => v.active).forEach(v => {
            rawList.push({
                ...v,
                isMvStandard: false,
                badgeClass: v.badgeClass || 'badge-vertical',
                badgeText: v.name,
                hasFile: Boolean(v.fileName),
                hasUrl: Boolean(v.url),
                hasContent: Boolean(v.embedOrContent)
            });
        });

        const total = rawList.length;
        return rawList.map((item, idx) => {
            const displayOrder = idx + 1;
            const pillars = this._parseMaterialPillars(item.embedOrContent);
            const scopeDetails = this._getVerticalScopeDetails(item.verticalKey || item.id, item.isMvStandard);
            return {
                ...item,
                displayOrder,
                displayOrderText: `Anexo #${displayOrder}`,
                slideTitleTag: `Slide Executivo #${displayOrder}`,
                partText: `Parte ${displayOrder} de ${total}`,
                isFirst: idx === 0,
                isLast: idx === total - 1,
                hasReference: Boolean(item.fileName || item.url),
                pillars,
                hasPillars: pillars.length > 0,
                scopeDetails
            };
        });
    }

    get hasActiveMaterials() {
        return this.activeMaterialsForPresentation.length > 0;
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
        const items = this.currentItems.map(item => this.normalizeItem(item));
        if (this.selectedTypeFilter === 'ALL') {
            return items;
        }
        return items.filter(it => (it.revenueType || '').toLowerCase().includes(this.selectedTypeFilter.toLowerCase()));
    }

    get productGroups() {
        const items = this.currentItems.map(item => this.normalizeItem(item));

        return GROUPS_CONFIG.map(group => {
            let groupItems = items.filter(it => (it.category || 'BASE') === group.id);

            if (this.selectedTypeFilter && this.selectedTypeFilter !== 'ALL') {
                groupItems = groupItems.filter(it => (it.revenueType || '').toLowerCase().includes(this.selectedTypeFilter.toLowerCase()));
            }

            let capexTotal = 0;
            let opexTotal = 0;
            let listTotal = 0;
            let revenueTotal = 0;
            let costTotal = 0;

            const formattedItems = groupItems.map(it => {
                const isOp = it.chargeType === 'OPEX' || (it.revenueType || '').toLowerCase().includes('manuten');
                const itemRev = (it.unitPrice || 0) * (it.quantity || 1);
                const itemList = (it.listPrice || 0) * (it.quantity || 1);
                const itemCost = (it.cost || 0) * (it.quantity || 1);

                if (isOp) {
                    opexTotal += itemRev;
                } else {
                    capexTotal += itemRev;
                }

                listTotal += itemList;
                revenueTotal += itemRev;
                costTotal += itemCost;

                let badgeClass = 'badge-tag badge-other';
                const rt = (it.revenueType || '').toLowerCase();
                if (rt.includes('manuten')) badgeClass = 'badge-tag badge-manutencao';
                else if (rt.includes('consult') || rt.includes('implan')) badgeClass = 'badge-tag badge-consultoria';
                else if (rt.includes('licen')) badgeClass = 'badge-tag badge-licenca';

                let marginBadgeClass = 'margin-pill margin-good';
                if (it.marginPercent < 25) marginBadgeClass = 'margin-pill margin-danger';
                else if (it.marginPercent < 40) marginBadgeClass = 'margin-pill margin-warning';

                const isEditing = this.editingItemNameId === it.id;
                return {
                    ...it,
                    isOpex: isOp,
                    chargeBadgeClass: isOp ? 'badge-charge badge-opex' : 'badge-charge badge-capex',
                    chargeLabel: isOp ? 'OPEX (/mês)' : 'CAPEX (Único)',
                    badgeClass,
                    marginBadgeClass,
                    listPriceFormatted: this.formatCurrency(it.listPrice),
                    unitPriceFormatted: this.formatCurrency(it.unitPrice),
                    totalPriceFormatted: this.formatCurrency(itemRev),
                    isItemDragging: this.draggedItemId === it.id,
                    rowClass: this.draggedItemId === it.id ? 'product-item-row is-dragging' : 'product-item-row',
                    categoryOptions: this.categoryOptions,
                    chargeTypeOptions: this.chargeTypeOptions,
                    isEditingName: isEditing,
                    tempNameValue: isEditing ? this.tempEditingName : (it.displayName || it.effectiveName),
                    effectiveName: it.effectiveName,
                    originalProductName: it.originalProductName,
                    hasCustomName: it.hasCustomName
                };
            });

            const isExpanded = this.groupExpandedState[group.id] !== false;
            const isTarget = this.activeDropTargetGroup === group.id;

            return {
                ...group,
                items: formattedItems,
                itemsCount: groupItems.length,
                hasItems: groupItems.length > 0,
                isExpanded,
                chevronIcon: isExpanded ? 'utility:chevrondown' : 'utility:chevronright',
                expandLabel: isExpanded ? 'Recolher grupo' : 'Expandir grupo',
                capexTotal,
                capexFormatted: this.formatCurrency(capexTotal),
                opexTotal,
                opexFormatted: this.formatCurrency(opexTotal) + '/mês',
                listTotal,
                revenueTotal,
                marginTotal: revenueTotal - costTotal,
                emptyTitle: `Nenhum produto em ${group.label}`,
                emptySubtitle: 'Adicione um novo módulo para iniciar.',
                addBtnLabel: `+ Adicionar Produto à ${group.label}`,
                cardClass: `group-card-wrapper ${group.accentClass} ${isTarget ? 'dropzone-active' : ''}`
            };
        });
    }

    get presentationGroups() {
        const items = this.currentItems.map(item => this.normalizeItem(item));

        return GROUPS_CONFIG.map(group => {
            const groupItems = items.filter(it => (it.category || 'BASE') === group.id);
            let capexTotal = 0;
            let opexTotal = 0;
            let listTotal = 0;
            let revenueTotal = 0;

            const formattedItems = groupItems.map(it => {
                const isOp = it.chargeType === 'OPEX' || (it.revenueType || '').toLowerCase().includes('manuten');
                const itemRev = (it.unitPrice || 0) * (it.quantity || 1);
                const itemList = (it.listPrice || 0) * (it.quantity || 1);

                if (isOp) opexTotal += itemRev; else capexTotal += itemRev;
                listTotal += itemList;
                revenueTotal += itemRev;

                let badgeClass = 'badge-tag badge-other';
                const rt = (it.revenueType || '').toLowerCase();
                if (rt.includes('manuten')) badgeClass = 'badge-tag badge-manutencao';
                else if (rt.includes('consult') || rt.includes('implan')) badgeClass = 'badge-tag badge-consultoria';
                else if (rt.includes('licen')) badgeClass = 'badge-tag badge-licenca';

                return {
                    ...it,
                    name: it.effectiveName,
                    productName: it.effectiveName,
                    effectiveName: it.effectiveName,
                    originalProductName: it.originalProductName,
                    hasCustomName: it.hasCustomName,
                    isOpex: isOp,
                    chargeBadgeClass: isOp ? 'badge-charge badge-opex' : 'badge-charge badge-capex',
                    chargeLabel: isOp ? 'OPEX' : 'CAPEX',
                    badgeClass,
                    listPriceFormatted: this.formatCurrency(it.listPrice),
                    unitPriceFormatted: this.formatCurrency(it.unitPrice),
                    totalPriceFormatted: this.formatCurrency(itemRev) + (isOp ? '/mês' : '')
                };
            });

            const discAmt = listTotal > revenueTotal ? listTotal - revenueTotal : 0;
            const discPct = listTotal > 0 ? ((discAmt / listTotal) * 100).toFixed(1) : '0';

            return {
                ...group,
                items: formattedItems,
                itemsCount: groupItems.length,
                hasItems: groupItems.length > 0,
                capexTotal,
                capexFormatted: this.formatCurrency(capexTotal),
                opexTotal,
                opexFormatted: this.formatCurrency(opexTotal) + '/mês',
                listTotal,
                listFormatted: this.formatCurrency(listTotal),
                revenueTotal,
                revenueFormatted: this.formatCurrency(revenueTotal),
                discountPercent: discPct,
                discountAmountFormatted: this.formatCurrency(discAmt)
            };
        });
    }

    get activeSummary() {
        const items = this.currentItems.map(item => this.normalizeItem(item));
        let totalRevenue = 0;
        let totalCost = 0;
        let totalList = 0;

        let baseCapex = 0, baseOpex = 0;
        let complementarCapex = 0, complementarOpex = 0;
        let opcionalCapex = 0, opcionalOpex = 0;

        items.forEach(it => {
            const rev = (it.unitPrice || 0) * (it.quantity || 1);
            const cost = (it.cost || 0) * (it.quantity || 1);
            const list = (it.listPrice || 0) * (it.quantity || 1);
            totalRevenue += rev;
            totalCost += cost;
            totalList += list;

            const cat = it.category || 'BASE';
            const isOp = it.chargeType === 'OPEX' || (it.revenueType || '').toLowerCase().includes('manuten');

            if (cat === 'BASE') {
                if (isOp) baseOpex += rev; else baseCapex += rev;
            } else if (cat === 'COMPLEMENTAR') {
                if (isOp) complementarOpex += rev; else complementarCapex += rev;
            } else if (cat === 'OPCIONAL') {
                if (isOp) opcionalOpex += rev; else opcionalCapex += rev;
            }
        });

        const totalMargin = totalRevenue - totalCost;
        const marginPercent = totalRevenue > 0 ? ((totalMargin / totalRevenue) * 100).toFixed(1) : '0';
        const discountAmount = totalList > totalRevenue ? totalList - totalRevenue : 0;
        const discountPercent = totalList > 0 ? ((discountAmount / totalList) * 100).toFixed(1) : '0';

        const contractedCapex = baseCapex + complementarCapex;
        const contractedOpex = baseOpex + complementarOpex;
        const totalCapexWithOptionals = contractedCapex + opcionalCapex;
        const totalOpexWithOptionals = contractedOpex + opcionalOpex;

        return {
            totalRevenue,
            totalCost,
            totalList,
            totalMargin,
            marginPercent,
            discountPercent,
            discountAmount,
            discountAmountFormatted: this.formatCurrency(discountAmount),
            baseCapex,
            baseOpex,
            baseCapexFormatted: this.formatCurrency(baseCapex),
            baseOpexFormatted: this.formatCurrency(baseOpex) + '/mês',
            complementarCapex,
            complementarOpex,
            complementarCapexFormatted: this.formatCurrency(complementarCapex),
            complementarOpexFormatted: this.formatCurrency(complementarOpex) + '/mês',
            opcionalCapex,
            opcionalOpex,
            opcionalCapexFormatted: this.formatCurrency(opcionalCapex),
            opcionalOpexFormatted: this.formatCurrency(opcionalOpex) + '/mês',
            contractedCapex,
            contractedOpex,
            contractedCapexFormatted: this.formatCurrency(contractedCapex),
            contractedOpexFormatted: this.formatCurrency(contractedOpex) + '/mês',
            totalCapexWithOptionals,
            totalOpexWithOptionals,
            totalCapexWithOptionalsFormatted: this.formatCurrency(totalCapexWithOptionals),
            totalOpexWithOptionalsFormatted: this.formatCurrency(totalOpexWithOptionals) + '/mês'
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
    // INTERAÇÕES, DRAG & DROP E CÁLCULOS
    // ==========================================

    toggleGroupExpand(event) {
        const groupId = event.currentTarget.dataset.groupId;
        if (groupId) {
            const current = this.groupExpandedState[groupId] !== false;
            this.groupExpandedState = {
                ...this.groupExpandedState,
                [groupId]: !current
            };
        }
    }

    // Handlers Drag & Drop
    handleDragStart(event) {
        const id = event.currentTarget.dataset.id;
        const groupId = event.currentTarget.dataset.groupId || event.currentTarget.dataset.group;
        this.draggedItemId = id;
        this.draggedGroupId = groupId;
        event.dataTransfer.setData('text/plain', id);
        event.dataTransfer.effectAllowed = 'move';
    }

    handleDragEnd() {
        this.draggedItemId = null;
        this.draggedGroupId = null;
        this.activeDropTargetGroup = null;
    }

    handleGroupDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }

    handleGroupDragEnter(event) {
        event.preventDefault();
        const grp = event.currentTarget.dataset.groupId;
        if (grp) {
            this.activeDropTargetGroup = grp;
        }
    }

    handleGroupDragLeave(event) {
        const related = event.relatedTarget;
        if (!event.currentTarget.contains(related)) {
            if (this.activeDropTargetGroup === event.currentTarget.dataset.groupId) {
                this.activeDropTargetGroup = null;
            }
        }
    }

    handleGroupDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        const targetGroup = event.currentTarget.dataset.groupId;
        const itemId = this.draggedItemId || event.dataTransfer.getData('text/plain');
        this.activeDropTargetGroup = null;
        if (itemId && targetGroup) {
            this.moveItemToGroup(itemId, targetGroup, null);
        }
    }

    handleItemDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
    }

    handleItemDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        const targetItemId = event.currentTarget.dataset.id;
        const targetGroup = event.currentTarget.dataset.groupId;
        const itemId = this.draggedItemId || event.dataTransfer.getData('text/plain');
        this.activeDropTargetGroup = null;
        if (itemId && targetGroup) {
            this.moveItemToGroup(itemId, targetGroup, targetItemId);
        }
    }

    moveItemToGroup(itemId, targetGroupId, targetItemId) {
        const currentList = (this.scenarios[this.activeScenarioKey] || []).map(it => this.normalizeItem(it));
        const sourceIdx = currentList.findIndex(it => it.id === itemId);
        if (sourceIdx === -1) return;

        const [draggedItem] = currentList.splice(sourceIdx, 1);
        const updatedItem = { ...draggedItem, category: targetGroupId };

        if (targetItemId && targetItemId !== itemId) {
            const destIdx = currentList.findIndex(it => it.id === targetItemId);
            if (destIdx !== -1) {
                currentList.splice(destIdx, 0, updatedItem);
            } else {
                currentList.push(updatedItem);
            }
        } else {
            let insertIdx = -1;
            for (let i = currentList.length - 1; i >= 0; i--) {
                if (currentList[i].category === targetGroupId) {
                    insertIdx = i + 1;
                    break;
                }
            }
            if (insertIdx !== -1) {
                currentList.splice(insertIdx, 0, updatedItem);
            } else {
                currentList.push(updatedItem);
            }
        }

        this.scenarios = {
            ...this.scenarios,
            [this.activeScenarioKey]: currentList
        };

        this.saveDraftSilently();

        const groupNames = { BASE: 'Base do Projeto', COMPLEMENTAR: 'Complementar', OPCIONAL: 'Opcional' };
        this.showToast('Item Organizado', `"${updatedItem.productName}" categorizado em ${groupNames[targetGroupId] || targetGroupId}.`, 'success');
    }

    handleItemCategoryChange(event) {
        const itemId = event.target.dataset.id;
        const newCategory = event.detail.value;
        if (itemId && newCategory) {
            this.moveItemToGroup(itemId, newCategory, null);
        }
    }

    handleItemChargeTypeChange(event) {
        const itemId = event.target.dataset.id;
        const newChargeType = event.detail.value;
        const currentList = [...(this.scenarios[this.activeScenarioKey] || [])];
        const idx = currentList.findIndex(it => it.id === itemId);
        if (idx !== -1) {
            currentList[idx] = { ...currentList[idx], chargeType: newChargeType };
            this.scenarios = { ...this.scenarios, [this.activeScenarioKey]: currentList };
            this.saveDraftSilently();
            this.showToast('Natureza Atualizada', `Produto atualizado para ${newChargeType}.`, 'info');
        }
    }

    // ==========================================
    // EDIÇÃO DE NOME COMERCIAL / DE APRESENTAÇÃO
    // ==========================================

    handleStartEditName(event) {
        event.stopPropagation();
        const id = event.currentTarget?.dataset?.id || event.target?.dataset?.id;
        const currentList = this.scenarios[this.activeScenarioKey] || [];
        const item = currentList.find(it => it.id === id);
        this.editingItemNameId = id;
        this.tempEditingName = item ? (item.displayName || item.effectiveName || item.productName || item.name || '') : '';
    }

    handleTempNameChange(event) {
        this.tempEditingName = event.detail.value !== undefined ? event.detail.value : event.target.value;
    }

    handleNameInputKeyDown(event) {
        if (event.key === 'Enter') {
            this.handleSaveItemName(event);
        } else if (event.key === 'Escape') {
            this.handleCancelEditName(event);
        }
    }

    handleSaveItemName(event) {
        if (event) event.stopPropagation();
        const id = event?.currentTarget?.dataset?.id || event?.target?.dataset?.id || this.editingItemNameId;
        if (!id) return;

        const currentList = [...(this.scenarios[this.activeScenarioKey] || [])];
        const idx = currentList.findIndex(it => it.id === id);
        if (idx !== -1) {
            const item = { ...currentList[idx] };
            const newName = (this.tempEditingName || '').trim();
            item.displayName = newName;
            currentList[idx] = this.normalizeItem(item);
            this.scenarios = {
                ...this.scenarios,
                [this.activeScenarioKey]: currentList
            };
            this.saveDraftSilently();
            this.showToast('Nome Atualizado', `Nome de apresentação salvo: "${currentList[idx].effectiveName}".`, 'success');
        }
        this.editingItemNameId = null;
        this.tempEditingName = '';
    }

    handleCancelEditName(event) {
        if (event) event.stopPropagation();
        this.editingItemNameId = null;
        this.tempEditingName = '';
    }

    handleResetItemName(event) {
        if (event) event.stopPropagation();
        const id = event?.currentTarget?.dataset?.id || event?.target?.dataset?.id;
        if (!id) return;

        const currentList = [...(this.scenarios[this.activeScenarioKey] || [])];
        const idx = currentList.findIndex(it => it.id === id);
        if (idx !== -1) {
            const item = { ...currentList[idx] };
            item.displayName = '';
            currentList[idx] = this.normalizeItem(item);
            this.scenarios = {
                ...this.scenarios,
                [this.activeScenarioKey]: currentList
            };
            this.saveDraftSilently();
            this.showToast('Nome Restaurado', `O produto voltou ao nome original "${currentList[idx].originalProductName}".`, 'info');
        }
        if (this.editingItemNameId === id) {
            this.editingItemNameId = null;
            this.tempEditingName = '';
        }
    }

    // Modal de Novo Produto
    handleAddProductToGroup(event) {
        const targetGroup = event.currentTarget.dataset.groupId || event.target.dataset.groupId || 'BASE';
        this.newProduct = {
            name: '',
            displayName: '',
            category: targetGroup,
            revenueType: targetGroup === 'BASE' ? 'Licenciamento' : (targetGroup === 'COMPLEMENTAR' ? 'Consultoria Implantação' : 'Licenciamento'),
            chargeType: 'CAPEX',
            quantity: 1,
            listPrice: 1000,
            discountPercent: 0,
            cost: 400
        };
        this.isAddProductModalOpen = true;
    }

    handleCloseAddProductModal() {
        this.isAddProductModalOpen = false;
    }

    handleNewProductFieldChange(event) {
        const field = event.target.dataset.field;
        let value = event.detail.value;
        if (event.target.type === 'number') {
            value = Number(value);
        }
        const updated = {
            ...this.newProduct,
            [field]: value
        };
        if (field === 'revenueType') {
            const rt = (value || '').toLowerCase();
            updated.chargeType = (rt.includes('manuten') || rt.includes('mensal') || rt.includes('saas') || rt.includes('suporte')) ? 'OPEX' : 'CAPEX';
        }
        this.newProduct = updated;
    }

    handleSaveNewProduct() {
        if (!this.newProduct.name || this.newProduct.name.trim() === '') {
            this.showToast('Campo Obrigatório', 'Por favor, informe o nome do produto ou módulo.', 'warning');
            return;
        }

        const qty = Number(this.newProduct.quantity) || 1;
        const listPrice = Number(this.newProduct.listPrice) || 0;
        const disc = Number(this.newProduct.discountPercent) || 0;
        const unitPrice = Number((listPrice * (1 - disc / 100)).toFixed(2));
        const cost = this.newProduct.cost !== undefined ? Number(this.newProduct.cost) : Number((listPrice * 0.40).toFixed(2));
        const totalPrice = unitPrice * qty;
        const totalCost = cost * qty;
        const totalMargin = totalPrice - totalCost;
        const marginPercent = totalPrice > 0 ? Number(((totalMargin / totalPrice) * 100).toFixed(2)) : 0;

        const originalName = this.newProduct.name.trim();
        const customName = (this.newProduct.displayName || '').trim();
        const effectiveName = customName || originalName;

        const newItem = this.normalizeItem({
            id: 'item_custom_' + Date.now(),
            productName: effectiveName,
            originalProductName: originalName,
            displayName: customName,
            revenueType: this.newProduct.revenueType,
            chargeType: this.newProduct.chargeType,
            category: this.newProduct.category,
            quantity: qty,
            listPrice: listPrice,
            unitPrice: unitPrice,
            cost: cost,
            discountPercent: disc,
            marginPercent: marginPercent,
            totalPrice: totalPrice,
            totalCost: totalCost,
            totalMargin: totalMargin
        });

        const currentList = [...(this.scenarios[this.activeScenarioKey] || [])];
        currentList.push(newItem);

        this.scenarios = {
            ...this.scenarios,
            [this.activeScenarioKey]: currentList
        };

        this.isAddProductModalOpen = false;
        this.saveDraftSilently();

        const groupNames = { BASE: 'Base do Projeto', COMPLEMENTAR: 'Complementar', OPCIONAL: 'Opcional' };
        this.showToast('Produto Adicionado', `"${newItem.effectiveName}" foi adicionado com sucesso em ${groupNames[newItem.category] || newItem.category}.`, 'success');
    }

    handleDeleteItem(event) {
        const itemId = event.target.dataset.id;
        if (!itemId) return;
        const currentList = (this.scenarios[this.activeScenarioKey] || []).filter(it => it.id !== itemId);
        this.scenarios = {
            ...this.scenarios,
            [this.activeScenarioKey]: currentList
        };
        this.saveDraftSilently();
        this.showToast('Produto Removido', 'O item foi removido da simulação.', 'info');
    }

    saveDraftSilently() {
        try {
            const draftPayload = {
                opportunityId: this.recordId,
                selectedQuoteId: this.selectedQuoteId,
                scenarios: this.scenarios,
                presentationState: this.presentationState,
                materialsConfig: this.materialsConfig,
                quotesData: this.quotesData,
                savedAt: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(draftPayload));
            this.hasLocalDraft = true;
        } catch (e) {
            console.warn('Erro ao salvar rascunho silencioso:', e);
        }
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
        let listPrice = (updated.listPrice !== undefined && updated.listPrice !== null) ? Number(updated.listPrice) : 0;
        let unitPrice = (updated.unitPrice !== undefined && updated.unitPrice !== null) ? Number(updated.unitPrice) : 0;
        const qty = (updated.quantity !== undefined && updated.quantity !== null && Number(updated.quantity) > 0) ? Number(updated.quantity) : 1;

        // Se o preço de tabela base for 0 mas houver preço praticado, fixa o praticado como base
        if (listPrice <= 0 && unitPrice > 0) {
            listPrice = unitPrice;
            updated.listPrice = listPrice;
        }

        if (newDiscount !== null && newDiscount !== undefined && newDiscount !== '') {
            const disc = Math.max(0, Math.min(100, parseFloat(newDiscount) || 0));
            updated.discountPercent = Number(disc.toFixed(2));
            if (listPrice > 0) {
                updated.unitPrice = Number((listPrice * (1 - (disc / 100))).toFixed(2));
            }
        } else if (newUnitPrice !== null && newUnitPrice !== undefined && newUnitPrice !== '') {
            const price = Math.max(0, parseFloat(newUnitPrice) || 0);
            updated.unitPrice = Number(price.toFixed(2));
            if (listPrice > 0) {
                const disc = ((listPrice - price) / listPrice) * 100;
                updated.discountPercent = Number(Math.max(disc, 0).toFixed(2));
            } else if (price > 0) {
                updated.listPrice = price;
                updated.discountPercent = 0;
            }
        }

        const cost = (updated.cost !== undefined && updated.cost !== null && Number(updated.cost) > 0)
            ? Number(updated.cost)
            : Number(((listPrice > 0 ? listPrice : updated.unitPrice) * 0.40).toFixed(2));
        updated.cost = cost;

        updated.totalPrice = Number((updated.unitPrice * qty).toFixed(2));
        updated.totalCost = Number((cost * qty).toFixed(2));
        updated.totalMargin = Number((updated.totalPrice - updated.totalCost).toFixed(2));
        updated.marginPercent = updated.totalPrice > 0 
            ? Number(((updated.totalMargin / updated.totalPrice) * 100).toFixed(2)) 
            : 0;

        return updated;
    }

    handleItemDiscountChange(event) {
        const itemId = event.target.dataset.id;
        const discountVal = event.detail.value !== undefined ? event.detail.value : event.target.value;
        this.updateItemInScenario(itemId, discountVal, null);
    }

    handleItemPriceChange(event) {
        const itemId = event.target.dataset.id;
        const priceVal = event.detail.value !== undefined ? event.detail.value : event.target.value;
        this.updateItemInScenario(itemId, null, priceVal);
    }

    updateItemInScenario(itemId, discountVal, priceVal) {
        const currentList = [...(this.scenarios[this.activeScenarioKey] || [])];
        const index = currentList.findIndex(it => it.id === itemId);
        if (index !== -1) {
            const updated = this.recalculateItem(currentList[index], discountVal, priceVal);
            currentList[index] = updated;
            this.scenarios = { ...this.scenarios, [this.activeScenarioKey]: currentList };
            this.saveDraftSilently();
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
        const categoryLines = (this.presentationGroups || []).map(g => {
            const itemLines = (g.items || []).map(it => {
                const displayNameStr = it.hasCustomName ? `${it.effectiveName} [Original: ${it.originalProductName}]` : (it.effectiveName || it.name);
                return `    - ${displayNameStr} (${it.chargeLabel}): ${it.totalPriceFormatted}`;
            }).join('\n');
            return `• ${g.label.toUpperCase()} (${g.itemsCount} itens)\n  Subtotais: CAPEX: ${g.capexFormatted} | OPEX: ${g.opexFormatted}\n${itemLines || '    (Nenhum produto)'}`;
        }).join('\n\n');

        const groupLines = this.revenueGroupSummary.map(g => 
            `  • ${g.type}: Tabela ${g.listFormatted} | Desc. ${g.discountPercent}% -> Proposto: ${g.revenueFormatted}`
        ).join('\n');

        const activeMats = this.activeMaterialsForPresentation || [];
        const materialsText = activeMats.length > 0 ? activeMats.map(m => {
            const tag = m.isMvStandard ? '[PADRÃO MV - ABERTURA]' : `[VERTICAL: ${m.name}]`;
            const fileLine = m.fileName ? `\n    Arquivo Anexo: ${m.fileName} (${m.fileSize || ''})` : '';
            const urlLine = m.url ? `\n    Acessar Material: ${m.url}` : '';
            const desc = m.embedOrContent || m.subtitle || '';
            return `• ${tag} ${m.title}${fileLine}${urlLine}\n    ${desc}`;
        }).join('\n\n') : 'Nenhum material anexado.';

        const textToCopy = `================================================
${this.presentationState.title.toUpperCase()}
===============================================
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
VISÃO EXECUTIVA DE ESCOPO (CAPEX & OPEX):
• Escopo Contratado (Base + Complementar):
    CAPEX: ${summary.contractedCapexFormatted}
    OPEX: ${summary.contractedOpexFormatted}
• Opcionais em Negociação:
    CAPEX: ${summary.opcionalCapexFormatted}
    OPEX: ${summary.opcionalOpexFormatted}
• Total com Opcionais:
    CAPEX: ${summary.totalCapexWithOptionalsFormatted}
    OPEX: ${summary.totalOpexWithOptionalsFormatted}
------------------------------------------------

MATERIAIS E ANEXOS COMERCIAIS (PADRÃO MV & VERTICAIS):
${materialsText}

------------------------------------------------
CATEGORIZAÇÃO DOS PRODUTOS & MÓDULOS:
${categoryLines}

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

        const activeMats = this.activeMaterialsForPresentation || [];
        const materialsFlowHtml = activeMats.map(m => {
            const isMv = m.isMvStandard;
            const borderCol = isMv ? '#008c77' : '#214b63';
            const badgeBg = isMv ? '#008c77' : '#214b63';
            const scope = m.scopeDetails || {};
            const scopeBadgeBg = scope.hasProducts ? '#059669' : (isMv ? '#0d9488' : '#64748b');

            const fileHtml = m.fileName ? `
                <div style="display: inline-flex; align-items: center; gap: 5px; font-size: 11px; background: #e0f2f1; color: #004d40; padding: 4px 10px; border-radius: 4px; font-weight: 600;">
                    &#128206; Anexo: <strong>${m.fileName}</strong> ${m.fileSize ? `(${m.fileSize})` : ''}
                </div>` : '';
            const linkHtml = m.url ? `
                <a href="${m.url}" target="_blank" style="display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: #008c77; text-decoration: none; font-weight: 600; padding: 4px 10px; background: #ffffff; border: 1px solid #d8e6e4; border-radius: 4px;">
                    &#128279; Material Online Oficial &rarr;
                </a>` : '';

            const pillarsHtml = (m.pillars || []).map(p => `
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid ${borderCol}; border-radius: 6px; padding: 10px 12px; box-sizing: border-box; flex: 1 1 calc(50% - 10px); min-width: 240px;">
                    <div style="font-size: 11.5px; font-weight: 700; color: #1e293b; margin-bottom: 4px; display: flex; align-items: center; gap: 5px;">
                        <span style="color: ${borderCol}; font-weight: 900;">&bull;</span> ${p.title}
                    </div>
                    <div style="font-size: 11px; color: #475569; line-height: 1.45; text-align: justify;">
                        ${p.desc}
                    </div>
                </div>
            `).join('');

            const scopeCalloutHtml = scope.showFinancials ? `
                <div style="margin-top: 12px; padding: 10px 14px; background: #f0fdf9; border: 1px solid #99f6e4; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                    <div style="font-size: 11px; color: #0f766e; font-weight: 600;">
                        &#10003; ${scope.summaryNote}
                    </div>
                    <div style="display: flex; gap: 14px; font-size: 11.5px;">
                        <span style="color: #214b63; font-weight: 700;">CAPEX: <strong>${scope.capexFormatted}</strong></span>
                        <span style="color: #008c77; font-weight: 700;">OPEX: <strong>${scope.opexFormatted}</strong></span>
                    </div>
                </div>
            ` : `
                <div style="margin-top: 12px; padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px; color: #64748b;">
                    &#9432; ${scope.summaryNote}
                </div>
            `;

            return `
                <div class="slide-executive-card" style="border: 1px solid #cbd5e1; border-top: 4px solid ${borderCol}; border-radius: 8px; padding: 20px 22px; margin-bottom: 22px; background: #ffffff; page-break-inside: avoid; break-inside: avoid; box-shadow: 0 1px 4px rgba(0,0,0,0.03);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="background: ${badgeBg}; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 12px; text-transform: uppercase; letter-spacing: 0.5px;">${m.badgeText}</span>
                            <span style="background: ${scopeBadgeBg}; color: #ffffff; font-size: 9.5px; font-weight: 700; padding: 2.5px 8px; border-radius: 10px; letter-spacing: 0.3px;">${scope.badgeScope}</span>
                        </div>
                        <span style="font-size: 11px; color: #64748b; font-weight: 700; background: #f8fafc; padding: 2px 8px; border-radius: 4px; border: 1px solid #e2e8f0;">${m.displayOrderText} &bull; Slide Executivo</span>
                    </div>
                    
                    <div style="font-size: 16.5px; font-weight: 800; color: #0f172a; margin-bottom: 4px; letter-spacing: -0.2px;">${m.title}</div>
                    ${m.subtitle ? `<div style="font-size: 12px; color: #64748b; font-style: italic; margin-bottom: 12px;">${m.subtitle}</div>` : ''}
                    
                    ${m.pillars && m.pillars.length > 0 ? `
                        <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 10px;">
                            ${pillarsHtml}
                        </div>
                    ` : ''}

                    ${scopeCalloutHtml}

                    ${(fileHtml || linkHtml) ? `
                        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 10px; margin-top: 12px; border-top: 1px dashed #e2e8f0;">
                            ${fileHtml}
                            ${linkHtml}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        const materialsSectionHtml = activeMats.length > 0 ? `
            <div style="margin-bottom: 26px;">
                <div style="font-size: 11px; font-weight: 700; color: #008c77; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px;">Apresentação Executiva da Solução</div>
                <div style="font-size: 17px; font-weight: 800; color: #214b63; margin-bottom: 14px; border-bottom: 2px solid #008c77; padding-bottom: 6px;">Slides &amp; Soluções Integradas MV Propostas para o Projeto</div>
                ${materialsFlowHtml}
            </div>
            <div style="margin-top: 26px; margin-bottom: 16px; border-top: 2px solid #214b63; padding-top: 14px; page-break-before: auto;">
                <div style="font-size: 11px; font-weight: 700; color: #214b63; text-transform: uppercase; letter-spacing: 0.8px;">Encerramento da Proposta</div>
                <div style="font-size: 18px; font-weight: 800; color: #162e3d; margin-bottom: 4px;">Resumo Comercial Executivo &amp; Condições de Investimento</div>
                <div style="font-size: 11.5px; color: #5a7382; margin-bottom: 12px;">Valores consolidados de CAPEX, OPEX e distribuição por categoria de escopo.</div>
            </div>
        ` : '';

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

        const categorySectionsHtml = (this.presentationGroups || []).map(grp => {
            const itemRows = grp.items && grp.items.length > 0 ? grp.items.map(it => `
                <tr>
                    <td style="padding: 8px 10px; border-bottom: 1px solid #edf4f5; color: #162e3d; font-weight: 600;">
                        ${it.effectiveName || it.name}
                        ${it.hasCustomName ? `<span style="display: block; font-size: 10px; color: #718894; font-weight: normal; margin-top: 1px;">Produto original: ${it.originalProductName}</span>` : ''}
                        <span style="display: inline-block; font-size: 9px; padding: 1px 5px; border-radius: 8px; margin-top: 2px; font-weight: 700; ${it.isOpex ? 'background: #e6f4f2; color: #008c77;' : 'background: #eef2f5; color: #214b63;'}">${it.chargeLabel}</span>
                    </td>
                    <td style="padding: 8px 10px; border-bottom: 1px solid #edf4f5; text-align: center; color: #5a7382; font-size: 11px;">
                        ${it.quantity || 1}
                    </td>
                    <td style="padding: 8px 10px; border-bottom: 1px solid #edf4f5; text-align: right; color: #5a7382; font-size: 11px;">
                        ${it.listPriceFormatted}
                    </td>
                    <td style="padding: 8px 10px; border-bottom: 1px solid #edf4f5; text-align: right; color: #008c77; font-weight: 600; font-size: 11px;">
                        ${it.discountPercent}%
                    </td>
                    <td style="padding: 8px 10px; border-bottom: 1px solid #edf4f5; text-align: right; font-weight: 700; color: #214b63; font-size: 12px;">
                        ${it.totalPriceFormatted}
                    </td>
                </tr>
            `).join('') : `
                <tr>
                    <td colspan="5" style="padding: 12px; text-align: center; color: #8da2ad; font-size: 11px; font-style: italic;">
                        Nenhum produto atribuído a esta categoria.
                    </td>
                </tr>
            `;

            let badgeBg = '#214b63';
            if (grp.id === 'COMPLEMENTAR') badgeBg = '#008c77';
            if (grp.id === 'OPCIONAL') badgeBg = '#d97706';

            return `
                <div style="margin-bottom: 16px; border: 1px solid #dbe6eb; border-radius: 6px; overflow: hidden;">
                    <div style="background: #f7fafb; padding: 8px 12px; border-bottom: 1px solid #dbe6eb; display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="display: inline-block; background: ${badgeBg}; color: #ffffff; font-size: 9px; font-weight: 700; padding: 2px 7px; border-radius: 10px; letter-spacing: 0.5px;">${grp.badgeText}</span>
                            <span style="font-weight: 700; font-size: 12px; color: #214b63;">${grp.label}</span>
                            <span style="font-size: 11px; color: #5a7382;">(${grp.itemsCount} itens)</span>
                        </div>
                        <div style="display: flex; gap: 14px; font-size: 11px;">
                            <span style="color: #214b63; font-weight: 600;">CAPEX: <strong>${grp.capexFormatted}</strong></span>
                            <span style="color: #008c77; font-weight: 600;">OPEX: <strong>${grp.opexFormatted}</strong></span>
                        </div>
                    </div>
                    <table style="margin-bottom: 0;">
                        <thead>
                            <tr>
                                <th style="font-size: 9.5px;">Produto / Módulo</th>
                                <th style="text-align: center; width: 45px; font-size: 9.5px;">Qtd</th>
                                <th style="text-align: right; width: 95px; font-size: 9.5px;">Tabela</th>
                                <th style="text-align: right; width: 65px; font-size: 9.5px;">Desc.</th>
                                <th style="text-align: right; width: 105px; font-size: 9.5px;">Investimento</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemRows}
                        </tbody>
                    </table>
                </div>
            `;
        }).join('');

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
            .slide-executive-card, .kpi-grid, .section-heading, table, .columns-grid, .signatures-grid {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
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

        ${materialsSectionHtml}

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

        <div class="section-heading">Visão Executiva do Escopo (CAPEX &amp; OPEX)</div>
        <div style="display: flex; gap: 12px; margin-bottom: 20px;">
            <div style="flex: 1; border: 1px solid #cde0e8; border-radius: 6px; padding: 10px 12px; background: #ffffff;">
                <div style="font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #214b63; margin-bottom: 4px;">Escopo Contratado (Base + Complementar)</div>
                <div style="font-size: 13px; font-weight: 700; color: #214b63;">CAPEX: ${summary.contractedCapexFormatted}</div>
                <div style="font-size: 12px; font-weight: 600; color: #008c77;">OPEX: ${summary.contractedOpexFormatted}</div>
            </div>
            <div style="flex: 1; border: 1px solid #fde68a; border-radius: 6px; padding: 10px 12px; background: #fffdf5;">
                <div style="font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #b45309; margin-bottom: 4px;">Opcionais em Negociação</div>
                <div style="font-size: 13px; font-weight: 700; color: #b45309;">CAPEX: ${summary.opcionalCapexFormatted}</div>
                <div style="font-size: 12px; font-weight: 600; color: #d97706;">OPEX: ${summary.opcionalOpexFormatted}</div>
            </div>
            <div style="flex: 1; border: 1.5px solid #214b63; border-radius: 6px; padding: 10px 12px; background: #f0f5f8;">
                <div style="font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #214b63; margin-bottom: 4px;">Total com Opcionais</div>
                <div style="font-size: 13px; font-weight: 700; color: #214b63;">CAPEX: ${summary.totalCapexWithOptionalsFormatted}</div>
                <div style="font-size: 12px; font-weight: 600; color: #008c77;">OPEX: ${summary.totalOpexWithOptionalsFormatted}</div>
            </div>
        </div>

        <div class="section-heading">Detalhamento dos Módulos por Categoria de Escopo</div>
        ${categorySectionsHtml}

        <div class="section-heading">Composição Consolidada por Linhas de Receita</div>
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
                materialsConfig: this.materialsConfig,
                quotesData: this.quotesData,
                savedAt: new Date().toISOString()
            };
            localStorage.setItem(this.storageKey, JSON.stringify(draftPayload));
            this.hasLocalDraft = true;
            this.showToast('Rascunho Salvo Localmente', 'Preços, cenários, materiais e textos da apresentação foram salvos no dispositivo.', 'success');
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

        const itemsToUpdate = (this.currentItems || [])
            .filter(it => it.id && !it.id.startsWith('item_custom_'))
            .map(it => ({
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
