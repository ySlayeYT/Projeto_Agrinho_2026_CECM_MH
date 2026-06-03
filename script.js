document.addEventListener("DOMContentLoaded", () => {
    // --- ELEMENTOS DA INTERFACE PRINCIPAL ---
    const calculateBtn = document.getElementById('calculateBtn');
    const syncCalcBtn = document.getElementById('syncCalcBtn');
    const printReportBtn = document.getElementById('printReportBtn'); 
    const a11yToggle = document.getElementById('a11yToggle'); 

    const iesScore = document.getElementById('iesScore');
    const recommendationList = document.getElementById('recommendationList');
    const badgesContainer = document.getElementById('badgesContainer'); 
    const economyValue = document.getElementById('economyValue'); 
    const sliders = document.querySelectorAll('.custom-slider');
    const movingBg = document.getElementById('movingBg');
    const levelMetric = document.getElementById('levelMetric');

    // Elementos do Mapeamento Regional (PR)
    const barWater = document.getElementById('barWater');
    const barBio = document.getElementById('barBio');
    const barRot = document.getElementById('barRot');
    const barEnergy = document.getElementById('barEnergy');

    const pctWater = document.getElementById('pctWater');
    const pctBio = document.getElementById('pctBio');
    const pctRot = document.getElementById('pctRot');
    const pctEnergy = document.getElementById('pctEnergy');

    const citySelect = document.getElementById('citySelect');

    // ==========================================
    // FUNCIONALIDADE 1: ACESSIBILIDADE (AUMENTAR LETRAS)
    // ==========================================
    if (a11yToggle) {
        let isLargeFont = false;
        a11yToggle.addEventListener('click', (e) => {
            e.preventDefault(); // Evita que a página role para o topo
            isLargeFont = !isLargeFont;
            
            if (isLargeFont) {
                document.body.style.fontSize = '115%'; // Aumenta a fonte
                a11yToggle.innerHTML = '👁️ A-'; // Muda o texto do botão
            } else {
                document.body.style.fontSize = '100%'; // Retorna ao normal
                a11yToggle.innerHTML = '👁️ A+';
            }
        });
    }

    // ==========================================
    // FUNCIONALIDADE 2: GERADOR DE RELATÓRIO PDF
    // ==========================================
    if (printReportBtn) {
        printReportBtn.addEventListener('click', () => {
            // Atualiza a data do relatório dinamicamente
            const printDateSpan = document.getElementById('printDate');
            if (printDateSpan) {
                const now = new Date();
                const formattedDate = now.toLocaleDateString('pt-BR') + ' às ' + now.toLocaleTimeString('pt-BR');
                printDateSpan.innerText = formattedDate;
            }
            // Dispara a impressão do navegador
            window.print();
        });
    }

    // ==========================================
    // BASE DE DADOS E MAPEAMENTO REGIONAL (IoT)
    // ==========================================
    const regionalData = {
        curitiba: { water: 85, bio: 70, rot: 90, energy: 60 },
        londrina: { water: 65, bio: 88, rot: 72, energy: 85 },
        maringa:  { water: 78, bio: 80, rot: 85, energy: 75 },
        cascavel: { water: 92, bio: 65, rot: 70, energy: 80 },
        ponta_grossa: { water: 70, bio: 75, rot: 80, energy: 90 }
    };

    function updateDashboardData(city) {
        const data = regionalData[city];
        if (!data) return;

        // Atualiza a largura (CSS width)
        if(barWater) barWater.style.width = data.water + "%";
        if(barBio) barBio.style.width = data.bio + "%";
        if(barRot) barRot.style.width = data.rot + "%";
        if(barEnergy) barEnergy.style.width = data.energy + "%";

        // Atualiza os textos de porcentagem
        if(pctWater) pctWater.innerText = data.water + "%";
        if(pctBio) pctBio.innerText = data.bio + "%";
        if(pctRot) pctRot.innerText = data.rot + "%";
        if(pctEnergy) pctEnergy.innerText = data.energy + "%";
    }

    // Escuta a mudança no Select (Botão IoT/Filtro)
    if (citySelect) {
        citySelect.addEventListener('change', (e) => {
            updateDashboardData(e.target.value);
        });
        // Inicializa com o valor padrão
        updateDashboardData(citySelect.value);
    }

    // ==========================================
    // EFEITO DO FUNDO MÓVEL (PARALLAX)
    // ==========================================
    if (window.innerWidth > 1024 && movingBg) {
        let ticking = false;
        document.addEventListener('mousemove', (e) => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const moveX = (e.clientX - window.innerWidth / 2) * 0.012;
                    const moveY = (e.clientY - window.innerHeight / 2) * 0.012;
                    movingBg.style.transform = `translate(${moveX}px, ${moveY}px) scale(1.06)`;
                    ticking = false;
                });
                ticking = true;
            }
        });
    }

    // ==========================================
    // SLIDERS E CÁLCULO DO IES (Índice de Equilíbrio)
    // ==========================================
    sliders.forEach(slider => {
        slider.addEventListener('input', () => {
            let valueId;
            if (slider.id === 'waterUsage') valueId = 'waterValue';
            if (slider.id === 'pesticideUsage') valueId = 'pesticideValue';
            if (slider.id === 'cropRotation') valueId = 'rotationValue';
            if (slider.id === 'solarEnergy') valueId = 'solarValue';
            
            if (valueId) {
                const targetLabel = document.getElementById(valueId);
                if (targetLabel) targetLabel.innerText = slider.value + '%';
            }
            debouncedCalculate();
        });
    });

    let scrollTimeout;
    const checkReveal = () => {
        const reveals = document.querySelectorAll('.visual-reveal');
        reveals.forEach(element => {
            const elementTop = element.getBoundingClientRect().top;
            const windowHeight = window.innerHeight;
            if (elementTop < windowHeight * 0.88) {
                element.classList.add('active');
            }
        });
    };
    
    window.addEventListener('scroll', () => {
        if (scrollTimeout) clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(checkReveal, 10);
    });

    function updateNativeChart(water, bio, rotation, energy) {
        if(barWater) { barWater.style.width = water + '%'; if(pctWater) pctWater.innerText = water + '%'; }
        if(barBio) { barBio.style.width = bio + '%'; if(pctBio) pctBio.innerText = bio + '%'; }
        if(barRot) { barRot.style.width = rotation + '%'; if(pctRot) pctRot.innerText = rotation + '%'; }
        if(barEnergy) { barEnergy.style.width = energy + '%'; if(pctEnergy) pctEnergy.innerText = energy + '%'; }
    }

    function calculateIES() {
        const waterInput = document.getElementById('waterUsage');
        const pesticideInput = document.getElementById('pesticideUsage');
        const rotationInput = document.getElementById('cropRotation');
        const solarInput = document.getElementById('solarEnergy');

        if (!waterInput || !pesticideInput || !rotationInput || !solarInput) return;

        const rawWater = parseInt(waterInput.value) || 0;
        const waterScore = 100 - rawWater; 
        
        const bio = parseInt(pesticideInput.value) || 0;
        const rotation = parseInt(rotationInput.value) || 0;
        const energy = parseInt(solarInput.value) || 0;

        const score = Math.round((waterScore * 0.3) + (bio * 0.25) + (rotation * 0.25) + (energy * 0.2));
        if (iesScore) iesScore.innerText = score;

        let level = "Crítico";
        if (score >= 50) level = "Regular";
        if (score >= 75) level = "Sustentável";
        if (score >= 90) level = "Premium Pro";
        if (levelMetric) levelMetric.innerText = level;

        const calcEconomy = Math.round((waterScore * 85) + (bio * 120) + (rotation * 90) + (energy * 150));
        if (economyValue) {
            economyValue.innerText = 'R$ ' + calcEconomy.toLocaleString('pt-BR') + ',00';
        }

        if (badgesContainer) {
            let badgesHTML = '';
            if (waterScore >= 70) badgesHTML += '<span class="badge-gamification">💧 Guardião das Águas</span>';
            if (bio >= 65) badgesHTML += '<span class="badge-gamification">🐞 Controle Biológico</span>';
            if (rotation >= 70) badgesHTML += '<span class="badge-gamification">🌱 Aliado do Solo</span>';
            if (energy >= 80) badgesHTML += '<span class="badge-gamification">☀️ Matriz Limpa</span>';
            if (score >= 90) badgesHTML += '<span class="badge-gamification" style="border-color:var(--primary-neon); color:var(--primary-neon);">🏆 Ouro Agrinho 2026</span>';
            
            if(badgesHTML === '') badgesHTML = '<span class="badge-gamification" style="color:var(--text-muted); border-color:var(--border-glass);">Nenhum selo desbloqueado</span>';
            badgesContainer.innerHTML = badgesHTML;
        }

        updateNativeChart(rawWater, bio, rotation, energy);
        generateRecommendations(rawWater, bio, rotation, energy, score);
    }

    let calcTimeout;
    function debouncedCalculate() {
        clearTimeout(calcTimeout);
        calcTimeout = setTimeout(calculateIES, 15);
    }

    function generateRecommendations(water, bio, rotation, energy, score) {
        if (!recommendationList) return;
        recommendationList.innerHTML = "";
        const recs = [];

        if (score >= 90) {
            recs.push("🏆 <strong>Certificação Máxima Detectada:</strong> Sua propriedade atende com perfeição ao equilíbrio preconizado pelo Agrinho 2026. Continue compartilhando este modelo sustentável!");
        }
        if (water > 40) {
            recs.push("💧 <strong>Otimização de Recursos Hídricos:</strong> O consumo bruto de captação está alto (" + water + "%). Implemente sistemas de gotejamento subterrâneo e sensores de umidade para reduzir a perda por evaporação.");
        }
        if (bio < 65) {
            recs.push("🌿 <strong>Equilíbrio Defensivo:</strong> Reduza a dependência de químicos pesados. Aumente a inserção de defensivos biológicos e controle integrado de pragas (MIP).");
        }
        if (rotation < 60) {
            recs.push("🌱 <strong>Manejo Orgânico do Solo:</strong> Intensifique a rotação de culturas (como leguminosas e braquiárias). Isso quebra ciclos de pragas e fixa nitrogênio natural na terra.");
        }
        if (energy < 50) {
            recs.push("⚡ <strong>Transição Energética:</strong> Monte um arranjo de painéis solares fotovoltaicos ou biomassa para alimentar as bombas de irrigação, tornando a operação autônoma e limpa.");
        }

        if (recs.length === 0) {
            recs.push("✅ O sistema operando com ótimas taxas ecológicas. Monitore os sensores periodicamente.");
        }

        recs.forEach(text => {
            const li = document.createElement('li');
            li.innerHTML = text;
            recommendationList.appendChild(li);
        });
    }

    if (calculateBtn) {
        calculateBtn.addEventListener('click', () => {
            calculateIES();
            calculateBtn.style.transform = "scale(0.95)";
            setTimeout(() => { calculateBtn.style.transform = "translateY(0) scale(1)"; }, 100);
        });
    }

    // ==========================================
    // SINCRONIZAÇÃO INTELIGENTE
    // ==========================================
    if (syncCalcBtn) {
        syncCalcBtn.addEventListener('click', () => {
            const getPercent = (inputValId, inputTotalId) => {
                const elVal = document.getElementById(inputValId);
                const elTot = document.getElementById(inputTotalId);
                if (!elVal || !elTot) return 0;
                
                const val = parseFloat(elVal.value) || 0;
                const tot = parseFloat(elTot.value) || 1; 
                return Math.min(Math.round((val / tot) * 100), 100);
            };

            const waterPct = getPercent('calcWaterInt', 'calcWaterTotal');
            const bioPct = getPercent('calcBio', 'calcBioTotal');
            const rotPct = getPercent('calcRotArea', 'calcRotTotal');
            const energyPct = getPercent('calcEnergyClean', 'calcEnergyTotal');

            const wUsage = document.getElementById('waterUsage');
            const pUsage = document.getElementById('pesticideUsage');
            const cRot = document.getElementById('cropRotation');
            const sEnergy = document.getElementById('solarEnergy');

            if (wUsage) wUsage.value = waterPct;
            if (pUsage) pUsage.value = bioPct;
            if (cRot) cRot.value = rotPct;
            if (sEnergy) sEnergy.value = energyPct;

            if (document.getElementById('waterValue')) document.getElementById('waterValue').innerText = waterPct + '%';
            if (document.getElementById('pesticideValue')) document.getElementById('pesticideValue').innerText = bioPct + '%';
            if (document.getElementById('rotationValue')) document.getElementById('rotationValue').innerText = rotPct + '%';
            if (document.getElementById('solarValue')) document.getElementById('solarValue').innerText = energyPct + '%';

            if(document.getElementById('lblStatusLavouras')) {
                document.getElementById('lblStatusLavouras').innerText = (waterPct < 45 && rotPct > 60) ? "EQUILIBRADO & PRODUTIVO" : "REQUER ATENÇÃO ECOLÓGICA";
            }
            if(document.getElementById('lblPegadaCarbono')) {
                document.getElementById('lblPegadaCarbono').innerText = energyPct > 60 ? "BAIXA EMISSÃO (Sustentável)" : "ALTO IMPACTO (Recomenda-se Transição)";
            }
            if(document.getElementById('lblAproveitamento')) {
                document.getElementById('lblAproveitamento').innerText = bioPct + "% da área total coberta";
            }

            const prevResults = document.getElementById('preventiveResults');
            if (prevResults) prevResults.style.display = 'block';

            calculateIES();
            
            const targetDashboard = document.getElementById('dashboard');
            if (targetDashboard) {
                targetDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    // ==========================================
    // DADOS DO TUTORIAL DE PASSOS
    // ==========================================
    const stepsData = [
        { title: "1. Diagnóstico Volumétrico", desc: "Vá até a <b>Calculadora Preventiva</b> e digite os números reais da sua fazenda (m³, hectares e kWh) para simular o aproveitamento de recursos." },
        { title: "2. Sincronização Inteligente", desc: "Clique em 'Sincronizar' para enviar as métricas direto ao Dashboard e abrir o relatório estruturado de pegada de carbono." },
        { title: "3. Ajuste Dinâmico", desc: "Use os Sliders analógicos no Dashboard para simular cenários futuros e balancear o Índice de Equilíbrio Sustentável (IES) em tempo real." },
        { title: "4. Diretrizes e Exportação", desc: "Verifique no rodapé do Dashboard a seção 'Ações IA' e clique em 'Relatório PDF' para imprimir sua matriz de sustentabilidade para avaliação." }
    ];

    const stepsContainer = document.getElementById('stepByStepContent');
    if (stepsContainer) {
        stepsData.forEach(step => {
            const stepBox = document.createElement('div');
            stepBox.style.background = 'rgba(255, 255, 255, 0.02)';
            stepBox.style.border = '1px solid rgba(255, 255, 255, 0.05)';
            stepBox.style.padding = '15px';
            stepBox.style.borderRadius = '10px';
            stepBox.style.textAlign = 'left';
            stepBox.innerHTML = `<h4 style="color:var(--gold-lux,#d4af37); margin:0 0 5px 0; font-size:15px;">${step.title}</h4>
                                 <p style="color:rgba(255,255,255,0.6); margin:0; font-size:13px; line-height:1.5;">${step.desc}</p>`;
            stepsContainer.appendChild(stepBox);
        });
    }
    
    // Inicia os cálculos e revelação de elementos ao carregar
    calculateIES();
    checkReveal();
    
    const initialReveals = document.querySelectorAll('.visual-reveal');
    initialReveals.forEach(element => {
        element.classList.add('active');
    });
});

window.onload = function() {
    window.scrollTo(0, 0);
};