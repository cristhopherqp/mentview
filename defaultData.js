/* ==========================================================================
   InfoMap — Dataset maestro inicial (defaultData.js)
   Compatible con file:// bajo el espacio de nombres global window.InfoMap
   ========================================================================== */

window.InfoMap = window.InfoMap || {};

window.InfoMap.DEFAULT_DATA = {
  version: '1.0',
  phases: [
    {
      id: 'estrategia',
      name: '1. Estrategia y Gobierno',
      color: '#4f46e5'
    },
    {
      id: 'diseno',
      name: '2. Diseño y Arquitectura',
      color: '#0891b2'
    },
    {
      id: 'construccion',
      name: '3. Construcción y Despliegue',
      color: '#d97706'
    },
    {
      id: 'operacion',
      name: '4. Operación, Datos y Decisión',
      color: '#059669'
    }
  ],
  companyLevels: [
    { level: 1, name: 'Nivel 1: Microempresa (1-3 TI)' },
    { level: 2, name: 'Nivel 2: PyME en crecimiento (5-15 TI)' },
    { level: 3, name: 'Nivel 3: Empresa mediana (20-80 TI)' },
    { level: 4, name: 'Nivel 4: Corporativo / Regulado (+100 TI)' }
  ],
  nodes: [
    /* ======================================================================
       FASE 1: ESTRATEGIA Y GOBIERNO (x = 72)
       ====================================================================== */
    {
      id: 'alta-gerencia',
      title: 'Alta Gerencia',
      phaseId: 'estrategia',
      x: 72,
      y: 110,
      minLevel: 1,
      absorbedBy: {},
      summary: 'Define la visión de negocio, asigna presupuesto y toma decisiones basadas en datos.',
      responsibilities: 'Establece los objetivos estratégicos y KPIs corporativos, prioriza inversiones en tecnología e información, patrocina iniciativas de transformación digital y evalúa resultados financieros y operativos a partir de la inteligencia de negocio.',
      deliverables: 'Plan estratégico y OKRs hacia Product Manager y Arquitecto Empresarial; presupuesto y techos de inversión hacia FinOps; mandato de cumplimiento y apetito de riesgo hacia DPO.',
      failureImpact: 'Los proyectos de TI se desconectan de la rentabilidad del negocio, se acumulan iniciativas sin patrocinio ejecutivo y los datos se quedan en reportes que nadie usa para decidir.',
      aiImpact: {
        level: 'alto',
        changes: 'Acelera el análisis de escenarios estratégicos con copilotos ejecutivos, exige definir políticas corporativas de adopción de IA y obliga a evaluar el retorno real más allá del entusiasmo tecnológico.',
        risks: 'Invertir en pilotos de IA sin caso de negocio claro, depender de resúmenes generativos sin validar supuestos o subestimar el impacto reputacional y regulatorio.'
      }
    },
    {
      id: 'arq-empresarial',
      title: 'Arquitecto Empresarial',
      phaseId: 'estrategia',
      x: 72,
      y: 300,
      minLevel: 4,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'alta-gerencia',
        '3': 'arq-software'
      },
      summary: 'Alinea capacidades de negocio, portafolio de aplicaciones y estándares tecnológicos.',
      responsibilities: 'Mantiene el mapa integral de procesos, sistemas y dominios de información de la organización; define principios arquitectónicos, evalúa decisiones de construir vs. comprar (build vs. buy) y evita la duplicidad de plataformas entre áreas.',
      deliverables: 'Mapa de capacidades, estándares tecnológicos y hoja de ruta de modernización hacia Arquitecto de Software y Arquitecto de Datos.',
      failureImpact: 'Proliferación de silos tecnológicos, compra de múltiples herramientas que resuelven lo mismo, costos de integración disparados y deuda estructural imposible de gobernar.',
      aiImpact: {
        level: 'alto',
        changes: 'Incorpora plataformas de modelos fundacionales, gateways de IA y arquitecturas agénticas dentro del mapa corporativo, estandarizando cómo los sistemas se conectan a LLMs.',
        risks: 'Shadow AI (áreas contratando herramientas de IA sin gobierno), dependencia excesiva de un único proveedor de modelos (vendor lock-in) y fragmentación de capacidades.'
      }
    },
    {
      id: 'pm-ba',
      title: 'Product Manager / Analista de Negocio',
      phaseId: 'estrategia',
      x: 72,
      y: 490,
      minLevel: 3,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'alta-gerencia'
      },
      summary: 'Traduce metas comerciales en requisitos claros, prioridades y criterios de valor.',
      responsibilities: 'Investiga necesidades de usuarios internos y clientes, define el backlog priorizado, redacta historias de usuario y reglas de negocio, coordina a diseño e ingeniería y mide la adopción tras cada entrega.',
      deliverables: 'Requisitos funcionales, casos de uso y criterios de aceptación hacia Diseñador UX/UI y Arquitecto de Software; priorización de métricas hacia Analista de Datos.',
      failureImpact: 'Se construyen funcionalidades técnicamente correctas pero inútiles para la operación, aumentan los retrabajos por requisitos ambiguos y se pierden oportunidades de mercado.',
      aiImpact: {
        level: 'transformador',
        changes: 'Usa IA para sintetizar entrevistas, redactar especificaciones y prototipar rápido; ahora además diseña experiencias probabilísticas donde el producto debe gestionar incertidumbre.',
        risks: 'Definir casos de uso de IA sin criterios medibles de calidad, ignorar modos de fallo en respuestas generativas o confiar ciegamente en requisitos redactados automáticamente.'
      }
    },
    {
      id: 'data-owner',
      title: 'Data Owner',
      phaseId: 'estrategia',
      x: 72,
      y: 680,
      minLevel: 3,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'alta-gerencia'
      },
      summary: 'Dueño de negocio de un dominio de datos; define significado, calidad y accesos.',
      responsibilities: 'Responde por un dominio específico (Clientes, Ventas, Finanzas, Inventario), aprueba definiciones oficiales de negocio, establece umbrales de calidad aceptables y autoriza quién puede consultar o modificar los datos de su dominio.',
      deliverables: 'Glosario de negocio, reglas de clasificación y políticas de acceso hacia Arquitecto de Datos y Especialista MDM; lineamientos operativos hacia Data Steward.',
      failureImpact: 'Cada departamento calcula métricas distintas para el mismo concepto (por ejemplo, tres cifras distintas de "venta neta") y nadie asume responsabilidad cuando los datos se degradan.',
      aiImpact: {
        level: 'medio',
        changes: 'Debe aprobar qué dominios de datos son aptos para entrenamiento, fine-tuning o bases RAG, asegurando que las definiciones semánticas sean entendibles tanto por humanos como por agentes.',
        risks: 'Autorizar el uso de datos sesgados o desactualizados en modelos de IA, generando respuestas corporativas erróneas con aparente autoridad.'
      }
    },
    {
      id: 'dpo',
      title: 'Data Protection Officer (DPO)',
      phaseId: 'estrategia',
      x: 72,
      y: 870,
      minLevel: 4,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'alta-gerencia',
        '3': 'data-owner'
      },
      summary: 'Vela por la privacidad, cumplimiento normativo y uso ético de datos personales.',
      responsibilities: 'Supervisa el cumplimiento de leyes de protección de datos (GDPR, LFPDPPP, leyes sectoriales), ejecuta evaluaciones de impacto en privacidad (DPIA), atiende derechos ARCO/supresión y audita bases legales de tratamiento y retención.',
      deliverables: 'Requisitos de privacidad por diseño hacia Ciberseguridad; matrices legales de retención hacia Gestión Documental (ECM); mandatos de purga y anonimización hacia ILM.',
      failureImpact: 'Multas regulatorias severas, demandas por uso indebido de datos personales, incidentes reputacionales críticos y bloqueo legal de productos o contratos empresariales.',
      aiImpact: {
        level: 'alto',
        changes: 'Evalúa transparencia algorítmica, sesgos discriminatorios, licitud del entrenamiento con datos personales y cumplimiento de nuevas regulaciones específicas de IA (como el AI Act).',
        risks: 'Exposición involuntaria de datos personales (PII) en prompts a proveedores externos, dificultad técnica para ejecutar el "derecho al olvido" en modelos o memorización indebida.'
      }
    },

    /* ======================================================================
       FASE 2: DISEÑO Y ARQUITECTURA (x = 532)
       ====================================================================== */
    {
      id: 'finops',
      title: 'FinOps',
      phaseId: 'diseno',
      x: 532,
      y: 110,
      minLevel: 4,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'devops-sre',
        '3': 'devops-sre'
      },
      summary: 'Optimiza costos de nube, almacenamiento, cómputo y consumo de APIs de IA.',
      responsibilities: 'Monitorea el gasto cloud por producto y área, define etiquetado de recursos (chargeback/showback), negocia reservas de capacidad, establece alertas de anomalías de consumo y balancea rendimiento frente a costo unitario.',
      deliverables: 'Presupuestos técnicos, cuotas de infraestructura y alertas hacia DevOps / SRE; límites de consumo, caché y presupuestos de tokens hacia Ingeniería de Software y MLOps.',
      failureImpact: 'Facturas de nube y de APIs de IA descontroladas, entornos de prueba abandonados consumiendo recursos y proyectos analíticos que cuestan más que el valor que generan.',
      aiImpact: {
        level: 'transformador',
        changes: 'Pasa de optimizar solo servidores y bases de datos a gestionar costos variables por token, selección dinámica de modelos (enrutamiento pequeño vs. grande), caché semántica y GPUs.',
        risks: 'Explosión súbita de costos por bucles de agentes autónomos, prompts sobredimensionados o despliegues RAG sin control de cuotas por usuario.'
      }
    },
    {
      id: 'ux-ui',
      title: 'Diseñador UX/UI',
      phaseId: 'diseno',
      x: 532,
      y: 295,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'ing-software'
      },
      summary: 'Diseña interfaces claras y flujos que minimizan errores en la captura de datos.',
      responsibilities: 'Realiza investigación con usuarios, diseña arquitectura de información, prototipos interactivos y sistemas de diseño, cuidando accesibilidad, claridad visual y validaciones ergonómicas en formularios y tableros.',
      deliverables: 'Prototipos navegables, especificaciones visuales y guías de componentes hacia Ingeniería de Software.',
      failureImpact: 'Sistemas confusos donde los usuarios capturan datos incompletos o incorrectos, baja adopción interna, saturación de soporte y procesos paralelos en hojas de cálculo.',
      aiImpact: {
        level: 'alto',
        changes: 'Diseña patrones conversacionales, citación de fuentes, estados de confianza e intervención humana (human-in-the-loop) para que los usuarios auditen las salidas de la IA.',
        risks: 'Interfaces que ocultan cuándo un contenido fue generado por IA, fomentando sesgo de automatización o frustración cuando el modelo falla sin ofrecer salida manual.'
      }
    },
    {
      id: 'arq-software',
      title: 'Arquitecto de Software',
      phaseId: 'diseno',
      x: 532,
      y: 480,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'ing-software'
      },
      summary: 'Diseña la estructura técnica, APIs, escalabilidad y resiliencia de los sistemas.',
      responsibilities: 'Define patrones arquitectónicos (monolito modular, microservicios, eventos), contratos de API, estrategias de tolerancia a fallos, observabilidad y decisiones técnicas críticas que guían a los equipos de desarrollo.',
      deliverables: 'Documentos de diseño técnico (ADR), contratos de API y estándares de código hacia Ingeniero de Software; especificación de eventos y protocolos hacia Ingeniero de Integración.',
      failureImpact: 'Sistemas frágiles que colapsan ante picos de carga, acoplamiento extremo que frena nuevos cambios y costos crecientes de mantenimiento por cada ajuste menor.',
      aiImpact: {
        level: 'alto',
        changes: 'Integra patrones de orquestación LLM, recuperación aumentada (RAG), colas asíncronas para inferencia lenta, mecanismos de fallback entre modelos y capas de guardrails.',
        risks: 'Acoplar la lógica crítica del negocio directamente a respuestas no deterministas de un LLM o introducir latencias inaceptables en flujos síncronos.'
      }
    },
    {
      id: 'arq-datos',
      title: 'Arquitecto de Datos',
      phaseId: 'diseno',
      x: 532,
      y: 665,
      minLevel: 4,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'analista-bi',
        '3': 'ing-datos'
      },
      summary: 'Modela el ciclo del dato: bases operacionales, lakehouse, linaje y vectores.',
      responsibilities: 'Diseña los modelos conceptuales, lógicos y analíticos de la empresa, define zonas de almacenamiento (bronce/plata/oro), estrategias de metadatos, linaje de extremo a extremo y arquitectura para datos estructurados y no estructurados.',
      deliverables: 'Modelos de datos físicos hacia DBA; diseño de pipelines y modelos analíticos hacia Ingeniería de Datos; arquitectura de chunking, embeddings y acceso vectorial hacia Ciberseguridad e Ingeniería.',
      failureImpact: 'Bases de datos inconsistentes, pipelines imposibles de escalar, duplicación masiva de tablas sin linaje conocido e incapacidad de cruzar datos entre ventas, finanzas y operación.',
      aiImpact: {
        level: 'transformador',
        changes: 'Expande la arquitectura tradicional para incluir bases de datos vectoriales, grafos de conocimiento, políticas de fragmentación (chunking) y metadatos ricos listos para IA.',
        risks: 'Indexar documentos obsoletos o contradictorios en bases vectoriales, perdiendo trazabilidad de qué versión del dato sustentó una respuesta generativa.'
      }
    },
    {
      id: 'mdm',
      title: 'Especialista MDM',
      phaseId: 'diseno',
      x: 532,
      y: 850,
      minLevel: 4,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'analista-bi',
        '3': 'data-owner'
      },
      summary: 'Unifica entidades maestras (clientes, productos, proveedores) en una fuente única.',
      responsibilities: 'Diseña y opera reglas de coincidencia, deduplicación y supervivencia (golden records) para entidades críticas compartidas entre ERP, CRM, e-commerce y plataformas analíticas.',
      deliverables: 'Catálogos maestros unificados y claves canónicas hacia Ingeniero de Integración y Arquitecto de Datos.',
      failureImpact: 'Clientes duplicados con distintos identificadores, facturación errónea, imposibilidad de tener una vista 360° del cliente y reportes de inventario desfasados.',
      aiImpact: {
        level: 'alto',
        changes: 'Utiliza modelos de similitud semántica y machine learning para detectar duplicados complejos y normalizar catálogos heterogéneos con mucha mayor precisión.',
        risks: 'Fusiones automáticas erróneas de entidades distintas (falsos positivos) que mezclan historiales médicos, financieros o comerciales de clientes diferentes.'
      }
    },
    {
      id: 'ecm',
      title: 'Gestión Documental (ECM)',
      phaseId: 'diseno',
      x: 532,
      y: 1035,
      minLevel: 3,
      absorbedBy: {
        '1': 'usuarios-soporte',
        '2': 'usuarios-soporte'
      },
      summary: 'Organiza, versiona y gobierna documentos no estructurados (contratos, PDFs, actas).',
      responsibilities: 'Administra repositorios documentales, taxonomías, metadatos obligatorios, flujos de aprobación, control de versiones vigentes y reglas de acceso sobre archivos corporativos, pólizas, manuales y expedientes.',
      deliverables: 'Corpus documental clasificado y vigente hacia Arquitecto de Datos (para búsqueda y RAG); matrices de permisos documentales (ACL) hacia Ciberseguridad.',
      failureImpact: 'Información crítica atrapada en correos o carpetas locales sin control de versiones, pérdida de evidencia contractual ante auditorías y uso de políticas obsoletas.',
      aiImpact: {
        level: 'transformador',
        changes: 'Pasa a ser un insumo estrella de la IA generativa (RAG): automatiza clasificación, extracción OCR/multimodal y etiquetado semántico de miles de expedientes.',
        risks: 'Alimentar un asistente RAG con borradores internos o versiones derogadas de contratos, exponiendo información confidencial o respuestas legalmente inválidas.'
      }
    },
    {
      id: 'ciberseguridad',
      title: 'Ciberseguridad / AppSec',
      phaseId: 'diseno',
      x: 532,
      y: 1220,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'devops-sre'
      },
      summary: 'Protege aplicaciones, APIs, identidades y datos frente a amenazas y fugas.',
      responsibilities: 'Diseña controles de autenticación y autorización (IAM/RBAC), realiza modelado de amenazas, revisiones AppSec, cifrado en tránsito y reposo, pruebas de penetración y respuesta ante incidentes de seguridad.',
      deliverables: 'Controles de seguridad, políticas de acceso y guardrails técnicos hacia Ingeniería de Software y DevOps / SRE.',
      failureImpact: 'Brechas de datos, ransomware, robo de credenciales, acceso no autorizado a información confidencial de clientes y paralización operativa total.',
      aiImpact: {
        level: 'transformador',
        changes: 'Amplía el perímetro hacia seguridad de IA: mitigación de prompt injection, aislamiento de permisos por documento en RAG, detección de fuga de datos y control de herramientas invocadas por agentes.',
        risks: 'Ataques indirectos embebidos en documentos (indirect prompt injection), escalación de privilegios vía asistentes RAG o exfiltración de secretos mediante plugins.'
      }
    },

    /* ======================================================================
       FASE 3: CONSTRUCCIÓN Y DESPLIEGUE (x = 992)
       ====================================================================== */
    {
      id: 'ing-software',
      title: 'Ingeniero de Software',
      phaseId: 'construccion',
      x: 992,
      y: 200,
      minLevel: 1,
      absorbedBy: {},
      summary: 'Construye aplicaciones, APIs, lógica de negocio y automatizaciones productivas.',
      responsibilities: 'Escribe, revisa y mantiene código fuente frontend y backend, implementa validaciones de negocio, integra servicios externos, automatiza pruebas unitarias y corrige incidencias productivas.',
      deliverables: 'Código versionado y artefactos compilados hacia Ingeniero de QA; servicios, APIs y webhooks hacia Ingeniero de Integración.',
      failureImpact: 'Imposibilidad de materializar soluciones digitales, errores recurrentes en producción, pérdida de datos por validaciones deficientes y estancamiento funcional.',
      aiImpact: {
        level: 'transformador',
        changes: 'Acelera drásticamente la codificación, refactorización y escritura de pruebas mediante asistentes de código; su foco migra hacia diseño, revisión crítica e integración de capacidades IA.',
        risks: 'Introducir vulnerabilidades sutiles, código duplicado difícil de mantener, dependencias inventadas o aprobar cambios generados por IA sin comprender sus efectos colaterales.'
      }
    },
    {
      id: 'ing-integracion',
      title: 'Ingeniero de Integración',
      phaseId: 'construccion',
      x: 992,
      y: 400,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'ing-software'
      },
      summary: 'Conecta aplicaciones mediante APIs, buses de eventos, colas y middleware.',
      responsibilities: 'Implementa orquestaciones entre ERP, CRM, pasarelas de pago y sistemas legados; gestiona API Gateways, colas de mensajería, reintentos, idempotencia y transformación de esquemas entre sistemas.',
      deliverables: 'Flujos de transacciones validadas y sincronizadas hacia Administrador de BD (DBA) y servicios empresariales.',
      failureImpact: 'Sistemas aislados que requieren doble captura manual, pedidos cobrados que no se reflejan en almacén, mensajes perdidos y descuadres contables crónicos.',
      aiImpact: {
        level: 'medio',
        changes: 'Usa IA para mapear esquemas complejos entre APIs heterogéneas y habilita conectores estandarizados (como servidores de herramientas/APIs) para que agentes consulten sistemas de forma segura.',
        risks: 'Permitir que un agente ejecute acciones transaccionales sin idempotencia, límites de tasa (rate limits) ni validación estricta de esquemas.'
      }
    },
    {
      id: 'dba',
      title: 'Administrador de BD (DBA)',
      phaseId: 'construccion',
      x: 992,
      y: 600,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'devops-sre'
      },
      summary: 'Garantiza disponibilidad, rendimiento, respaldos e integridad transaccional (OLTP).',
      responsibilities: 'Administra motores de bases de datos productivos, optimiza consultas e índices, diseña estrategias de respaldo y recuperación ante desastres (RPO/RTO), controla accesos privilegiados y habilita réplicas o captura de cambios (CDC).',
      deliverables: 'Réplicas y flujos CDC confiables hacia Ingeniero de Datos; particiones históricas y datos fríos hacia Especialista ILM.',
      failureImpact: 'Lentitud crítica en horas pico, corrupción de transacciones, pérdida irrecuperable de información ante fallos de disco o caídas prolongadas del negocio.',
      aiImpact: {
        level: 'medio',
        changes: 'Apoya el tuning automático de consultas, detección predictiva de cuellos de botella y administración de extensiones vectoriales (como pgvector) junto a datos relacionales.',
        risks: 'Ejecutar scripts de migración o mantenimiento sugeridos por IA sin pruebas en entornos previos, o sobrecargar la BD transaccional con búsquedas vectoriales mal indexadas.'
      }
    },
    {
      id: 'ing-qa',
      title: 'Ingeniero de QA',
      phaseId: 'construccion',
      x: 992,
      y: 800,
      minLevel: 2,
      absorbedBy: {
        '1': 'ing-software'
      },
      summary: 'Verifica calidad funcional, rendimiento, regresión y evaluaciones de IA (AI Evals).',
      responsibilities: 'Diseña planes de prueba manuales y automatizados, valida criterios de aceptación, ejecuta pruebas de carga y seguridad funcional, registra defectos y certifica la calidad antes del paso a producción.',
      deliverables: 'Releases certificados hacia DevOps / SRE; reportes de AI Evals y conjuntos de prueba aprobados hacia Ingeniero MLOps / LLMOps.',
      failureImpact: 'Defectos graves llegan directamente a clientes y usuarios internos, aumentan los costos de corrección en producción y se erosiona la confianza en los sistemas.',
      aiImpact: {
        level: 'transformador',
        changes: 'Automatiza generación de casos y datos de prueba, y adopta un rol estratégico creando suites de AI Evals (evaluación de fidelidad, relevancia, alucinaciones y red-teaming).',
        risks: 'Evaluar sistemas generativos solo con pruebas deterministas clásicas, dejando pasar degradaciones silenciosas cuando cambia un prompt o una versión de modelo.'
      }
    },
    {
      id: 'devops-sre',
      title: 'DevOps / SRE',
      phaseId: 'construccion',
      x: 992,
      y: 1000,
      minLevel: 2,
      absorbedBy: {
        '1': 'ing-software'
      },
      summary: 'Automatiza despliegues (CI/CD), infraestructura en la nube y confiabilidad operativa.',
      responsibilities: 'Construye pipelines de integración y despliegue continuo, gestiona infraestructura como código (IaC), define SLOs/SLIs, implementa monitoreo, alertas, escalado automático y planes de recuperación ante incidentes.',
      deliverables: 'Aplicaciones desplegadas, estables y monitoreadas hacia Usuarios Operativos y Soporte.',
      failureImpact: 'Despliegues manuales riesgosos que provocan caídas frecuentes, tiempos largos de recuperación, falta de visibilidad ante fallos y cuellos de botella para liberar mejoras.',
      aiImpact: {
        level: 'alto',
        changes: 'Incorpora AIOps para correlación inteligente de incidentes y diagnóstico rápido de logs, además de operar infraestructura con aceleradores GPU y gateways de modelos.',
        risks: 'Automatizar remediaciones en producción basadas en diagnósticos erróneos de IA o perder trazabilidad de cambios aplicados por scripts generados sin revisión.'
      }
    },

    /* ======================================================================
       FASE 4: OPERACIÓN, DATOS Y DECISIÓN (x = 1452)
       ====================================================================== */
    {
      id: 'usuarios-soporte',
      title: 'Usuarios Operativos y Soporte',
      phaseId: 'operacion',
      x: 1452,
      y: 110,
      minLevel: 1,
      absorbedBy: {},
      summary: 'Operan el negocio día a día, capturan el dato en origen y atienden incidencias.',
      responsibilities: 'Ejecutan procesos comerciales, logísticos y administrativos sobre las aplicaciones productivas, registran transacciones en el punto de origen, escalan fallos y resuelven incidencias de primer y segundo nivel.',
      deliverables: 'Datos transaccionales y eventos capturados en origen hacia Data Steward e Integración; retroalimentación operativa y tickets hacia Product Manager y Soporte técnico.',
      failureImpact: 'Si la captura inicial es negligente o el soporte no contiene errores operativos, toda la cadena analítica posterior trabaja sobre basura ("garbage in, garbage out").',
      aiImpact: {
        level: 'transformador',
        changes: 'Se apoyan en copilotos de atención, clasificación automática de tickets y asistentes de conocimiento (RAG) que reducen tiempos de respuesta y errores de captura.',
        risks: 'Aceptar respuestas alucinadas del asistente frente a clientes finales o introducir datos confidenciales en herramientas públicas no autorizadas.'
      }
    },
    {
      id: 'data-steward',
      title: 'Data Steward',
      phaseId: 'operacion',
      x: 1452,
      y: 295,
      minLevel: 4,
      absorbedBy: {
        '1': 'usuarios-soporte',
        '2': 'analista-bi',
        '3': 'data-owner'
      },
      summary: 'Vigila la calidad operativa diaria de los datos y resuelve excepciones de negocio.',
      responsibilities: 'Ejecuta controles continuos de completitud, unicidad y consistencia, documenta diccionarios y linaje funcional, coordina la limpieza de registros defectuosos y hace cumplir las reglas definidas por el Data Owner.',
      deliverables: 'Registros validados y reglas de remediación hacia Ingeniero de Integración y equipos analíticos; reportes de salud del dato hacia Data Owner.',
      failureImpact: 'Degradación silenciosa de bases de datos, clientes mal categorizados, rechazos en facturación y desconfianza crónica de los directivos hacia cualquier tablero.',
      aiImpact: {
        level: 'alto',
        changes: 'Emplea detección automática de anomalías y perfilado asistido por IA para identificar patrones de error a gran escala y sugerir reglas de calidad de forma proactiva.',
        risks: 'Automatizar correcciones masivas sin validación de dominio que alteren cifras históricas auditables o enmascaren un fallo real en el sistema de origen.'
      }
    },
    {
      id: 'ing-datos',
      title: 'Ingeniero de Datos',
      phaseId: 'operacion',
      x: 1452,
      y: 480,
      minLevel: 3,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'analista-bi'
      },
      summary: 'Construye pipelines ETL/ELT que transforman datos crudos en activos analíticos.',
      responsibilities: 'Ingesta datos desde bases transaccionales, APIs y archivos hacia el Data Warehouse o Lakehouse; aplica pruebas de calidad en pipelines, orquesta cargas programadas o en tiempo real y optimiza tablas analíticas.',
      deliverables: 'Data Marts y capas semánticas curadas hacia Analista de Datos / BI; datasets limpios y Feature Stores hacia Científico de Datos.',
      failureImpact: 'Los analistas pasan el 80% de su tiempo limpiando planillas manualmente, los reportes llegan días tarde y no existe una fuente confiable para analítica ni IA.',
      aiImpact: {
        level: 'alto',
        changes: 'Además de tablas estructuradas, construye pipelines de ingesta documental, actualización incremental de embeddings y observabilidad de datos para flujos RAG y agentes.',
        risks: 'Pipelines con cambios de esquema silenciosos o re-indexaciones fallidas que dejan a los modelos consumiendo información desactualizada o incompleta.'
      }
    },
    {
      id: 'analista-bi',
      title: 'Analista de Datos / BI',
      phaseId: 'operacion',
      x: 1452,
      y: 665,
      minLevel: 2,
      absorbedBy: {
        '1': 'alta-gerencia'
      },
      summary: 'Convierte datos curados en tableros KPI, análisis de tendencias e insights accionables.',
      responsibilities: 'Modela métricas de negocio, diseña visualizaciones ejecutivas y operativas, investiga variaciones en ventas, costos o retención y acompaña a líderes en la interpretación correcta de indicadores.',
      deliverables: 'Tableros KPI ejecutivos y análisis de desempeño hacia Alta Gerencia; métricas de embudo, retención y uso de producto hacia Product Manager.',
      failureImpact: 'La empresa opera a ciegas, reacciona demasiado tarde ante caídas de ventas o fugas de margen y toma decisiones basadas en intuiciones en lugar de evidencia.',
      aiImpact: {
        level: 'transformador',
        changes: 'Integra interfaces de lenguaje natural sobre métricas (Text-to-SQL / BI conversacional) y generación rápida de narrativas; su valor crece en curar la capa semántica y el criterio de negocio.',
        risks: 'Consultas SQL generadas por IA con cruces (joins) erróneos que producen cifras plausibles pero falsas si falta una capa semántica gobernada.'
      }
    },
    {
      id: 'cientifico-datos',
      title: 'Científico de Datos',
      phaseId: 'operacion',
      x: 1452,
      y: 850,
      minLevel: 4,
      absorbedBy: {
        '1': 'alta-gerencia',
        '2': 'analista-bi',
        '3': 'analista-bi'
      },
      summary: 'Desarrolla modelos predictivos, estadísticos y de IA para anticipar escenarios.',
      responsibilities: 'Formula problemas analíticos avanzados (demanda, churn, fraude, precios, recomendación), ejecuta experimentación estadística, entrena y valida modelos de ML/DL y evalúa métricas de desempeño y sesgo.',
      deliverables: 'Modelos validados y artefactos de inferencia hacia Ingeniero MLOps / LLMOps; hallazgos de segmentación y experimentos hacia Product Manager.',
      failureImpact: 'La organización solo mira el pasado de forma descriptiva y pierde ventaja competitiva al no anticipar fugas de clientes, rupturas de stock ni fraudes.',
      aiImpact: {
        level: 'transformador',
        changes: 'Combina ML clásico con modelos fundacionales, ajuste fino (fine-tuning), técnicas de evaluación semántica y diseño de flujos híbridos (predictivo + generativo).',
        risks: 'Usar LLMs costosos donde un modelo estadístico simple era más preciso y explicable, o desplegar modelos con sesgos ocultos y fuga de datos (data leakage).'
      }
    },
    {
      id: 'mlops-llmops',
      title: 'Ingeniero MLOps / LLMOps',
      phaseId: 'operacion',
      x: 1452,
      y: 1035,
      minLevel: 4,
      absorbedBy: {
        '1': 'ing-software',
        '2': 'devops-sre',
        '3': 'devops-sre'
      },
      summary: 'Despliega, versiona y monitorea modelos de ML y LLMs en producción continua.',
      responsibilities: 'Administra registros de modelos y prompts, despliega endpoints de inferencia con baja latencia, monitorea deriva de datos y calidad (drift), registra trazas de LLM y gestiona reentrenamientos y rollbacks seguros.',
      deliverables: 'Predicciones y servicios de IA monitoreados en vivo hacia Alta Gerencia y aplicaciones operativas.',
      failureImpact: 'Los modelos se quedan eternamente en notebooks experimentales o se degradan silenciosamente en producción sin que nadie detecte alucinaciones ni pérdida de precisión.',
      aiImpact: {
        level: 'transformador',
        changes: 'Rol nacido y potenciado por la era de la IA: incorpora observabilidad de trazas multi-paso, gestión de prompts como código, evaluación continua en línea y enrutamiento de modelos.',
        risks: 'Cambios silenciosos en APIs de modelos externos que rompen salidas estructuradas, fuga de información en logs de trazas o degradación progresiva sin alertas.'
      }
    },
    {
      id: 'ilm',
      title: 'Especialista ILM / Disposición Final',
      phaseId: 'operacion',
      x: 1452,
      y: 1220,
      minLevel: 4,
      absorbedBy: {
        '1': 'usuarios-soporte',
        '2': 'devops-sre',
        '3': 'ecm'
      },
      summary: 'Gestiona el ciclo de vida completo del dato: archivado frío, retención y purga segura.',
      responsibilities: 'Implementa políticas de movimiento automático de datos a almacenamiento frío (tiering), controla plazos fiscales y legales de conservación, ejecuta borrado seguro o anonimización certificada y genera actas de disposición final.',
      deliverables: 'Actas de purga, evidencia de retención y auditoría de disposición final hacia DPO; liberación de espacio y optimización de almacenamiento hacia DBA y FinOps.',
      failureImpact: 'Acumulación infinita de datos obsoletos que encarece almacenamiento y respaldos, expone datos vencidos ante filtraciones y genera incumplimientos legales por no borrar a tiempo.',
      aiImpact: {
        level: 'medio',
        changes: 'Debe extender las políticas de vencimiento y purga hacia índices vectoriales, cachés de prompts y copias de datasets de entrenamiento para que los datos expirados no sobrevivan en la IA.',
        risks: 'Eliminar un registro en la base transaccional mientras permanece indexado en un almacén vectorial RAG, violando plazos legales de supresión.'
      }
    }
  ],
  edges: [
    /* Fase 1 -> Estrategia y Fase 2 */
    { id: 'e-ger-arqe', from: 'alta-gerencia', to: 'arq-empresarial', label: 'Visión y capacidades' },
    { id: 'e-ger-pm', from: 'alta-gerencia', to: 'pm-ba', label: 'Objetivos y OKRs' },
    { id: 'e-ger-dpo', from: 'alta-gerencia', to: 'dpo', label: 'Mandato regulatorio' },
    { id: 'e-ger-finops', from: 'alta-gerencia', to: 'finops', label: 'Presupuesto TI / IA' },
    { id: 'e-arqe-arqs', from: 'arq-empresarial', to: 'arq-software', label: 'Estándares tech' },
    { id: 'e-arqe-arqd', from: 'arq-empresarial', to: 'arq-datos', label: 'Dominios de datos' },
    { id: 'e-pm-ux', from: 'pm-ba', to: 'ux-ui', label: 'Historias y flujos' },
    { id: 'e-pm-arqs', from: 'pm-ba', to: 'arq-software', label: 'Requisitos negocio' },
    { id: 'e-owner-arqd', from: 'data-owner', to: 'arq-datos', label: 'Reglas y clasificación' },
    { id: 'e-owner-mdm', from: 'data-owner', to: 'mdm', label: 'Criterios dato maestro' },
    { id: 'e-dpo-ecm', from: 'dpo', to: 'ecm', label: 'Retención y privacidad' },
    { id: 'e-dpo-sec', from: 'dpo', to: 'ciberseguridad', label: 'Controles privacidad' },

    /* Fase 2 -> Diseño interno y Fase 3 */
    { id: 'e-ux-dev', from: 'ux-ui', to: 'ing-software', label: 'Prototipos UX/UI' },
    { id: 'e-arqs-dev', from: 'arq-software', to: 'ing-software', label: 'Diseño técnico y APIs' },
    { id: 'e-arqs-int', from: 'arq-software', to: 'ing-integracion', label: 'Contratos de eventos' },
    { id: 'e-arqd-dba', from: 'arq-datos', to: 'dba', label: 'Modelo físico OLTP' },
    { id: 'e-ecm-arqd', from: 'ecm', to: 'arq-datos', label: 'Corpus documental RAG' },
    { id: 'e-arqd-sec', from: 'arq-datos', to: 'ciberseguridad', label: 'Esquema RAG y ACL' },
    { id: 'e-mdm-int', from: 'mdm', to: 'ing-integracion', label: 'Registros dorados' },
    { id: 'e-sec-dev', from: 'ciberseguridad', to: 'ing-software', label: 'Guardrails y AppSec' },
    { id: 'e-finops-dev', from: 'finops', to: 'ing-software', label: 'Cuotas y límite tokens' },
    { id: 'e-finops-devops', from: 'finops', to: 'devops-sre', label: 'Límites cloud y alertas' },

    /* Fase 3 -> Construcción y Fase 4 */
    { id: 'e-dev-qa', from: 'ing-software', to: 'ing-qa', label: 'Código y casos prueba' },
    { id: 'e-dev-int', from: 'ing-software', to: 'ing-integracion', label: 'Servicios y webhooks' },
    { id: 'e-int-dba', from: 'ing-integracion', to: 'dba', label: 'Transacciones validadas' },
    { id: 'e-qa-devops', from: 'ing-qa', to: 'devops-sre', label: 'Release certificado' },
    { id: 'e-qa-mlops', from: 'ing-qa', to: 'mlops-llmops', label: 'AI Evals aprobados' },
    { id: 'e-devops-usr', from: 'devops-sre', to: 'usuarios-soporte', label: 'App en producción' },
    { id: 'e-dba-ingd', from: 'dba', to: 'ing-datos', label: 'CDC / réplicas OLTP' },
    { id: 'e-dba-ilm', from: 'dba', to: 'ilm', label: 'Históricos para archivo' },

    /* Fase 4 -> Operación, Datos y Decisión */
    { id: 'e-usr-steward', from: 'usuarios-soporte', to: 'data-steward', label: 'Captura operativa' },
    { id: 'e-steward-int', from: 'data-steward', to: 'ing-integracion', label: 'Datos validados' },
    { id: 'e-ingd-bi', from: 'ing-datos', to: 'analista-bi', label: 'Data Marts curados' },
    { id: 'e-ingd-ds', from: 'ing-datos', to: 'cientifico-datos', label: 'Datasets / Features' },
    { id: 'e-ds-mlops', from: 'cientifico-datos', to: 'mlops-llmops', label: 'Modelos entrenados' },

    /* Ciclos de retorno (Feedback Fase 4 -> Fase 1) */
    { id: 'e-bi-ger', from: 'analista-bi', to: 'alta-gerencia', label: 'Tableros KPI ejecutivos' },
    { id: 'e-bi-pm', from: 'analista-bi', to: 'pm-ba', label: 'Métricas uso y embudo' },
    { id: 'e-ds-pm', from: 'cientifico-datos', to: 'pm-ba', label: 'Insights y segmentación' },
    { id: 'e-mlops-ger', from: 'mlops-llmops', to: 'alta-gerencia', label: 'Predicciones en vivo' },
    { id: 'e-ilm-dpo', from: 'ilm', to: 'dpo', label: 'Auditoría de purga' }
  ],
  scenarios: [
    {
      id: 'esc-venta-decision',
      name: '1. Ciclo de vida de una venta y decisión gerencial',
      description: 'Recorrido completo de un pedido desde su captura en el punto de venta hasta la decisión ejecutiva y su disposición final legal.',
      steps: [
        {
          nodeId: 'usuarios-soporte',
          edgeId: null,
          title: 'Captura operativa de la venta',
          detail: 'Un asesor comercial registra un nuevo pedido en el CRM/POS. Aquí nace el dato transaccional: identificador del cliente, productos, descuentos aplicados, método de pago y canal de venta.'
        },
        {
          nodeId: 'data-steward',
          edgeId: 'e-usr-steward',
          title: 'Validación de calidad y consistencia',
          detail: 'Se ejecutan reglas de calidad de dominio supervisadas por el Data Steward: verificación fiscal del cliente, eliminación de duplicados y validación de campos obligatorios antes de propagar la orden.'
        },
        {
          nodeId: 'ing-integracion',
          edgeId: 'e-steward-int',
          title: 'Integración entre CRM, ERP y facturación',
          detail: 'El bus de eventos y las APIs del Ingeniero de Integración orquestan la venta de forma idempotente: descuentan inventario en el ERP, emiten factura electrónica y confirman el pago sin doble captura.'
        },
        {
          nodeId: 'dba',
          edgeId: 'e-int-dba',
          title: 'Persistencia transaccional ACID (OLTP)',
          detail: 'El pedido queda persistido en la base de datos transaccional administrada por el DBA con garantías de integridad referencial, respaldos continuos y replicación para captura de cambios (CDC).'
        },
        {
          nodeId: 'ing-datos',
          edgeId: 'e-dba-ingd',
          title: 'Pipeline analítico (CDC hacia Data Warehouse)',
          detail: 'El Ingeniero de Datos ingesta los eventos de venta mediante CDC, cruza la operación con costos y catálogos maestros, aplica pruebas automatizadas de calidad y publica tablas curadas (capa Oro).'
        },
        {
          nodeId: 'analista-bi',
          edgeId: 'e-ingd-bi',
          title: 'Actualización de tablero ejecutivo BI',
          detail: 'El Analista de Datos refresca los KPIs corporativos de ingresos, margen por línea de producto, ticket promedio y tasa de conversión, detectando una caída regional en recompra.'
        },
        {
          nodeId: 'cientifico-datos',
          edgeId: 'e-ingd-ds',
          title: 'Modelo predictivo de demanda y fuga (churn)',
          detail: 'El Científico de Datos utiliza los mismos datasets curados para entrenar y recalibrar un modelo que estima la probabilidad de abandono de clientes y proyecta demanda para el próximo trimestre.'
        },
        {
          nodeId: 'mlops-llmops',
          edgeId: 'e-ds-mlops',
          title: 'Despliegue productivo y monitoreo del modelo',
          detail: 'MLOps despliega la nueva versión del modelo predictivo con monitoreo de deriva (data drift) y expone puntajes de riesgo y pronósticos confiables hacia los sistemas de negocio.'
        },
        {
          nodeId: 'alta-gerencia',
          edgeId: 'e-bi-ger',
          title: 'Decisión estratégica basada en evidencia',
          detail: 'Alta Gerencia combina los tableros BI de ventas reales con las predicciones de demanda y churn para aprobar ajustes de inventario, campañas de retención y presupuesto comercial del siguiente ciclo.'
        },
        {
          nodeId: 'ilm',
          edgeId: 'e-dba-ilm',
          title: 'Archivado en almacenamiento frío y purga final',
          detail: 'Años después, vencida la vigencia operativa y cumplida la retención fiscal, el Especialista ILM mueve los registros antiguos a almacenamiento frío y ejecuta la purga o anonimización segura de datos personales.'
        },
        {
          nodeId: 'dpo',
          edgeId: 'e-ilm-dpo',
          title: 'Cierre regulatorio y auditoría de privacidad',
          detail: 'El DPO recibe y valida el acta de disposición final emitida por ILM, garantizando cumplimiento legal ante auditorías y evitando conservar datos personales vencidos.'
        }
      ]
    },
    {
      id: 'esc-modulo-rag',
      name: '2. Implementación de un nuevo módulo con IA (RAG)',
      description: 'Flujo de extremo a extremo para lanzar un asistente interno de consulta documental basado en Generación Aumentada por Recuperación (RAG).',
      steps: [
        {
          nodeId: 'alta-gerencia',
          edgeId: null,
          title: 'Definición del objetivo de negocio con IA',
          detail: 'Alta Gerencia patrocina un asistente interno RAG para reducir en 50% el tiempo que los equipos tardan en consultar políticas, contratos y manuales técnicos, fijando presupuesto y métricas de valor.'
        },
        {
          nodeId: 'dpo',
          edgeId: 'e-ger-dpo',
          title: 'Evaluación legal y de privacidad (DPIA)',
          detail: 'El DPO evalúa el caso de uso antes de tocar datos: prohíbe indexar expedientes con datos sensibles (PII) sin anonimizar, revisa términos del proveedor LLM para impedir reentrenamiento y fija reglas de trazabilidad.'
        },
        {
          nodeId: 'ecm',
          edgeId: 'e-dpo-ecm',
          title: 'Curación de documentos no estructurados (ECM)',
          detail: 'Gestión Documental identifica el repositorio oficial de PDFs, manuales y contratos vigentes, excluye borradores obsoletos y adjunta metadatos de departamento, vigencia y nivel de confidencialidad.'
        },
        {
          nodeId: 'arq-datos',
          edgeId: 'e-ecm-arqd',
          title: 'Arquitectura de chunking, embeddings y vectores',
          detail: 'El Arquitecto de Datos define la estrategia de fragmentación documental, los metadatos obligatorios por fragmento, el motor de búsqueda híbrida (léxica + vectorial) y la sincronización cuando un documento cambia.'
        },
        {
          nodeId: 'ciberseguridad',
          edgeId: 'e-arqd-sec',
          title: 'Blindaje contra prompt injection y control ACL',
          detail: 'Ciberseguridad diseña filtrado estricto de permisos (el usuario solo recupera fragmentos de documentos que ya tiene permiso de leer), sanitización contra prompt injection indirecto y bloqueo de fuga de datos.'
        },
        {
          nodeId: 'finops',
          edgeId: 'e-ger-finops',
          title: 'Control de costos de tokens y cuotas',
          detail: 'FinOps modela el costo por consulta según tamaño de contexto y volumen esperado, establece presupuestos mensuales, caché semántica para preguntas frecuentes y límites de tokens por usuario.'
        },
        {
          nodeId: 'ing-software',
          edgeId: 'e-sec-dev',
          title: 'Desarrollo del módulo RAG y guardrails',
          detail: 'Ingeniería de Software implementa la interfaz con citas verificables a la fuente original, el orquestador RAG, los controles de seguridad AppSec y los topes de consumo definidos con FinOps.'
        },
        {
          nodeId: 'ing-qa',
          edgeId: 'e-dev-qa',
          title: 'Validación mediante AI Evals y red-teaming',
          detail: 'QA ejecuta un conjunto dorado de preguntas evaluando fidelidad a las fuentes, relevancia de recuperación, tasa de alucinación y pruebas adversariales de inyección de instrucciones antes de certificar.'
        },
        {
          nodeId: 'mlops-llmops',
          edgeId: 'e-qa-mlops',
          title: 'Despliegue y observabilidad continua en LLMOps',
          detail: 'El Ingeniero LLMOps publica el asistente con versionado de prompts, trazabilidad de cada recuperación, alertas de latencia, calidad y gasto real por token, permitiendo rollback inmediato ante degradaciones.'
        }
      ]
    }
  ]
};
