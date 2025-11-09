// ===== MODAL DE DOAÇÃO =====

let selectedAmount = 0;
let selectedAmountCents = 0;
let isGeneratingPix = false; // Flag para evitar múltiplas chamadas

function openDonationModal() {
    const modal = document.getElementById('donationModal');
    
    if (!modal) {
        console.error('Modal não encontrado!');
        return;
    }
    
    modal.style.display = 'flex';
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Reset do modal
    resetDonationModal();
}

function closeDonationModal() {
    const modal = document.getElementById('donationModal');
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }, 300);
    
    // Reset do modal
    resetDonationModal();
}

function resetDonationModal() {
    // Remove seleção de botões
    document.querySelectorAll('.donation-amount-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Limpa input personalizado
    const customAmount = document.getElementById('customAmount');
    if (customAmount) customAmount.value = '';
    
    // Esconde loading
    const loading = document.getElementById('donationLoading');
    const submitBtn = document.getElementById('donationSubmitBtn');
    if (loading) loading.style.display = 'none';
    if (submitBtn) {
        submitBtn.style.display = 'block';
        // Desabilita o botão por padrão (só funciona com valor personalizado)
        submitBtn.disabled = true;
    }
    
    // Reset variáveis
    selectedAmount = 0;
    selectedAmountCents = 0;
}

function selectAmount(amount) {
    // Remove seleção anterior
    document.querySelectorAll('.donation-amount-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Adiciona seleção ao botão clicado
    if (event && event.target) {
        event.target.classList.add('selected');
    }
    
    // Define valores
    selectedAmount = amount;
    selectedAmountCents = amount * 100;
    
    // Limpa input personalizado
    const customAmount = document.getElementById('customAmount');
    if (customAmount) customAmount.value = '';
    
    // Desabilita botão DOAR AGORA (apenas para valores personalizados)
    const submitBtn = document.getElementById('donationSubmitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
    }
    
    console.log(`Valor selecionado: R$ ${amount} (${selectedAmountCents} centavos)`);
    
    // Redireciona direto para generatePix()
    generatePix();
}

function selectCustomAmount() {
    const customInput = document.getElementById('customAmount');
    if (!customInput) return;
    
    const value = parseFloat(customInput.value);
    const submitBtn = document.getElementById('donationSubmitBtn');
    
    if (value && value > 0) {
        // Remove seleção de botões
        document.querySelectorAll('.donation-amount-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        // Define valores
        selectedAmount = value;
        selectedAmountCents = Math.round(value * 100);
        
        // Habilita botão DOAR AGORA
        if (submitBtn) {
            submitBtn.disabled = false;
        }
        
        console.log(`Valor personalizado: R$ ${value} (${selectedAmountCents} centavos)`);
    } else {
        // Se não há valor válido, desabilita o botão
        if (submitBtn) {
            submitBtn.disabled = true;
        }
        selectedAmount = 0;
        selectedAmountCents = 0;
    }
}

async function generatePix() {
    // Debug: Log dos valores
    console.log(`generatePix chamado - selectedAmount: ${selectedAmount}, selectedAmountCents: ${selectedAmountCents}`);
    
    // Proteção contra múltiplas chamadas
    if (isGeneratingPix) {
        console.log('generatePix já está em execução, ignorando chamada duplicada');
        return;
    }
    
    // Verifica se há valor selecionado
    if (selectedAmount <= 0) {
        alert('Por favor, selecione um valor para doar ou digite um valor personalizado.');
        return;
    }
    
    // Marca como em execução
    isGeneratingPix = true;
    
    // Mostra loading e desabilita botão
    const submitBtn = document.getElementById('donationSubmitBtn');
    const loading = document.getElementById('donationLoading');
    if (submitBtn) {
        submitBtn.style.display = 'none';
        submitBtn.disabled = true;
    }
    if (loading) loading.style.display = 'block';
    
    try {
        // Captura UTM parameters do window.utmParams ou localStorage
        const getUtmParams = () => {
            // Tenta pegar do window.utmParams (criado pelo latest.js)
            if (window.utmParams && window.utmParams.entries) {
                const utms = {};
                for (const [key, value] of window.utmParams.entries()) {
                    if (key.startsWith('utm_') && value && value !== 'null' && value !== 'undefined') {
                        utms[key] = value;
                    }
                }
                return utms;
            }
            
            // Fallback: tenta pegar do localStorage
            const utms = {};
            const utmKeys = ['utm_source', 'utm_campaign', 'utm_medium', 'utm_content', 'utm_term'];
            utmKeys.forEach(key => {
                const value = localStorage.getItem(key);
                if (value && value !== 'null' && value !== 'undefined') {
                    utms[key] = value;
                }
            });
            return utms;
        };
        
        const utms = getUtmParams();
        console.log('UTMs capturados:', utms);
        
        // Monta o body com UTMs
        const bodyParams = new URLSearchParams();
        bodyParams.append('amount', selectedAmountCents);
        bodyParams.append('valor', selectedAmount);
        
        // Adiciona UTMs ao body se existirem
        Object.keys(utms).forEach(key => {
            bodyParams.append(key, utms[key]);
        });
        
        // Debug: Log do payload
        console.log(`Enviando para API: ${bodyParams.toString()}`);
        
        // Chama API do PIX
        const response = await fetch('gerarpix/index.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: bodyParams.toString()
        });
        
        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            // Redireciona para o gerarpix/index.php com os dados
            redirectToPixPage(data, utms);
        } else {
            throw new Error(data.error || 'Erro ao gerar PIX');
        }
        
    } catch (error) {
        console.error('Erro ao gerar PIX:', error);
        alert('Erro ao gerar PIX. Tente novamente.');
        
        // Volta ao estado normal
        const loading = document.getElementById('donationLoading');
        const submitBtn = document.getElementById('donationSubmitBtn');
        if (loading) loading.style.display = 'none';
        if (submitBtn) submitBtn.style.display = 'block';
    } finally {
        // Libera a flag
        isGeneratingPix = false;
    }
}

function redirectToPixPage(data, utms = {}) {
    // Fecha o modal
    closeDonationModal();
    
    // Redireciona para o gerarpix/index.php com os dados do PIX
    const params = new URLSearchParams();
    params.append('transaction_id', data.transaction_id);
    params.append('amount', data.amount);
    params.append('qr_code', data.qr_code);
    params.append('pix_string', data.pix_string);
    
    // Adiciona UTMs à URL se existirem
    Object.keys(utms).forEach(key => {
        params.append(key, utms[key]);
    });
    
    const pixUrl = `gerarpix/index.php?${params.toString()}`;
    
    // Redireciona após um pequeno delay para o modal fechar
    setTimeout(() => {
        window.location.href = pixUrl;
    }, 300);
}

// Atualiza a função scrollToDonation para abrir o modal
function scrollToDonation() {
    openDonationModal();
}

// Event listeners para o modal
document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById('donationModal');
    if (!modal) {
        console.error('Modal donationModal não encontrado!');
        return;
    }
    
    // Input personalizado
    const customAmount = document.getElementById('customAmount');
    if (customAmount) {
        customAmount.addEventListener('input', selectCustomAmount);
    }
});

// ===== ERROR HANDLING =====

// Captura erros JavaScript
window.addEventListener('error', (e) => {
    console.error('Erro JavaScript:', e.error);
});

// Captura erros de Promise rejeitadas
window.addEventListener('unhandledrejection', (e) => {
    console.error('Promise rejeitada:', e.reason);
    e.preventDefault();
});

// Exporta funções para uso global
window.scrollToDonation = scrollToDonation;
window.openDonationModal = openDonationModal;
window.closeDonationModal = closeDonationModal;
window.selectAmount = selectAmount;
window.generatePix = generatePix;

// ===== GOOGLE PIXEL =====
// Movido para <head> do index.html para evitar duplicação

// ===== NOTIFICAÇÕES DE DOAÇÕES =====
(function() {
    const names = [
        "João Silva", "Maria Oliveira", "Pedro Santos", "Ana Souza",
        "Lucas Pereira", "Juliana Costa", "Gabriel Lima", "Larissa Almeida",
        "Rafael Fernandes", "Camila Rocha", "Matheus Carvalho", "Isabela Gomes",
        "Felipe Ribeiro", "Beatriz Martins", "Gustavo Araujo", "Mariana Teixeira",
        "Daniel Melo", "Fernanda Barros", "Bruno Correia", "Carolina Duarte"
    ];

    function getRandomName() {
        return names[Math.floor(Math.random() * names.length)];
    }

    function getRandomAmount() {
        return (Math.floor(Math.random() * (150 - 15 + 1)) + 15).toFixed(2);
    }

    function showNotification(name, amount) {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        const notif = document.createElement('div');
        notif.className = 'notification';
        notif.textContent = `${name} acabou de doar R$${amount}`;
        container.appendChild(notif);

        setTimeout(() => {
            notif.remove();
        }, 6000);
    }

    // Mostrar notificações apenas quando DOM estiver pronto
    document.addEventListener('DOMContentLoaded', function() {
        let count = 0;
        const interval = setInterval(() => {
            if (count >= 10) {
                clearInterval(interval);
                return;
            }
            showNotification(getRandomName(), getRandomAmount());
            count++;
        }, 6500);
    });
})();

// ===== BARRA DE PROGRESSO =====
(function() {
    function initializeProgressBar() {
        const progressBar = document.getElementById("progressBar");
        const amountRaised = document.getElementById("amountRaised");
        const donationsEl = document.getElementById("donations5");
        
        if (progressBar && amountRaised && donationsEl) {
            let currentValue = 8074;
            let currentProgress = (currentValue / 20000) * 100;
            
            progressBar.value = currentProgress;
            amountRaised.textContent = `R$ ${currentValue.toLocaleString()}`;
            donationsEl.textContent = '487';
        }
    }

    // Tenta inicializar imediatamente
    initializeProgressBar();
    
    // Se não funcionou, tenta quando o DOM estiver pronto
    if (document.readyState === 'loading') {
        document.addEventListener("DOMContentLoaded", initializeProgressBar);
    }

    document.addEventListener("DOMContentLoaded", function() {
        let currentValue = 8074;
        const goal = 20000;
        let currentProgress = (currentValue / goal) * 100;
        const progressBar = document.getElementById("progressBar");
        const amountRaised = document.getElementById("amountRaised");
        const donationsEl = document.getElementById("donations5");
        let donations = 487;

        if (!progressBar || !amountRaised || !donationsEl) return;

        // Garante valores corretos no carregamento
        progressBar.value = currentProgress;
        amountRaised.textContent = `R$ ${currentValue.toLocaleString()}`;
        donationsEl.textContent = donations.toString();

        function formatCurrency(value) {
            return `R$ ${value.toLocaleString()}`;
        }

        function animateValue(start, end, duration, callback) {
            const range = end - start;
            const stepTime = Math.max(Math.floor(duration / range), 10);
            let startTime = null;

            function step(timestamp) {
                if (!startTime) startTime = timestamp;
                const progress = timestamp - startTime;
                const increment = Math.floor(start + (range * (progress / duration)));

                if (increment < end) {
                    callback(increment);
                    requestAnimationFrame(step);
                } else {
                    callback(end);
                }
            }

            requestAnimationFrame(step);
        }

        const interval2 = setInterval(() => {
            if (currentValue >= goal * 0.97) {
                clearInterval(interval2);
                return;
            }

            // Incremento do valor arrecadado
            const increment = Math.floor(Math.random() * 21) + 5;
            const newValue = currentValue + increment;

            animateValue(currentValue, newValue, 1000, (val) => {
                currentValue = val;
                amountRaised.textContent = formatCurrency(val);
                currentProgress = (val / goal) * 100;
                progressBar.value = currentProgress;
            });

            // Incrementa 1 doação por ciclo
            donations += 1;
            donationsEl.textContent = donations;

        }, 6300);
    });
})();

// ===== MODAL CNPJ =====
document.addEventListener('DOMContentLoaded', function() {
    const trigger = document.getElementById('cnpjTrigger');
    const modal = document.getElementById('cnpjModal');
    const img = document.getElementById('cnpjImage');

    if (!trigger || !modal || !img) return;

    const openModal = () => {
        const src = trigger?.dataset?.img || '';
        if (src) img.src = src;
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
        modal.setAttribute('aria-hidden', 'true');
        img.removeAttribute('src');
        document.body.style.overflow = '';
    };

    trigger.addEventListener('click', openModal);
    modal.addEventListener('click', (e) => {
        if (e.target.matches('[data-close-modal], .modal__backdrop')) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') closeModal();
    });
});

// ===== CLICK HANDLERS PARA DOAÇÃO (já no index.html, mas duplicando aqui para garantir) =====
// Intercepta QUALQUER clique nos botões/links de doação e só abre o modal.
document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-element-id="btn_donate"] a, a.gfm-donate-button, a[href="#comoDoarPix"], [data-open-donation]');
    if (!a) return;

    // Bloqueia toda e qualquer navegação/scroll
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

    // Se for <a>, neutraliza o href pra cliques futuros
    if (a.tagName === 'A') {
        a.setAttribute('href', 'javascript:void(0)');
        a.setAttribute('role', 'button');
    }

    // Abre o modal
    if (typeof openDonationModal === 'function') {
        openDonationModal();
    } else {
        console.error('openDonationModal() não encontrada.');
    }
}, true); // capture=true para vencer outros handlers da página

// Listener para fechar o modal (X, backdrop, ESC)
document.addEventListener('click', function (e) {
    // Fecha ao clicar no X ou backdrop
    if (e.target.matches('[data-close]') || e.target.classList.contains('donation-modal') || e.target.classList.contains('donation-modal__backdrop')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof closeDonationModal === 'function') {
            closeDonationModal();
        }
    }
}, true); // capture=true para garantir execução

// Fecha modal com ESC
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const modal = document.getElementById('donationModal');
        if (modal && modal.classList.contains('show')) {
            if (typeof closeDonationModal === 'function') {
                closeDonationModal();
            }
        }
    }
});

// Opcional: se algum script ainda trocar o hash, desfazemos imediatamente:
window.addEventListener('hashchange', function (e) {
    if (location.hash === '#comoDoarPix') {
        history.replaceState(null, document.title, window.location.pathname + window.location.search);
    }
}, true);

// ===== SLIDER DE IMAGENS =====
document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('.mi-slider');
    if (!root) return;

    const track = root.querySelector('.mi-slider__track');
    const slides = Array.from(root.querySelectorAll('.mi-slide'));
    const prev = root.querySelector('.mi-prev');
    const next = root.querySelector('.mi-next');
    const dots = Array.from(root.querySelectorAll('.mi-dots button'));
    const viewport = root.querySelector('.mi-slider__viewport');

    if (!track || !prev || !next || !viewport) return;

    let i = 0, lock = false, timer = null;

    const go = (idx) => {
        if (lock) return;
        lock = true;
        i = (idx + slides.length) % slides.length;
        track.style.transform = `translateX(-${i * 100}%)`;
        dots.forEach((d, di) => d.classList.toggle('is-active', di === i));
        setTimeout(() => lock = false, 360);
    };

    const nextSlide = () => go(i + 1);
    const startAuto = () => { if (!timer) timer = setInterval(nextSlide, 4500); };
    const stopAuto = () => { clearInterval(timer); timer = null; };

    prev.addEventListener('click', () => go(i - 1));
    next.addEventListener('click', () => go(i + 1));

    // suporte a toque para mobile
    prev.addEventListener('touchstart', (e) => { e.preventDefault(); go(i - 1); }, { passive: false });
    next.addEventListener('touchstart', (e) => { e.preventDefault(); go(i + 1); }, { passive: false });

    dots.forEach((d, di) => d.addEventListener('click', () => go(di)));

    // swipe touch
    let startX = 0, delta = 0, isTouch = false;
    viewport.addEventListener('touchstart', (e) => {
        isTouch = true; startX = e.touches[0].clientX; delta = 0; stopAuto();
    }, { passive: true });
    viewport.addEventListener('touchmove', (e) => {
        if (!isTouch) return;
        delta = e.touches[0].clientX - startX;
        track.style.transform = `translateX(calc(-${i * 100}% + ${delta}px))`;
    }, { passive: true });
    viewport.addEventListener('touchend', () => {
        isTouch = false;
        const threshold = 50;
        if (Math.abs(delta) > threshold) go(i + (delta < 0 ? 1 : -1));
        else go(i);
        startAuto();
    });

    // pausa no hover (desktop)
    root.addEventListener('mouseenter', stopAuto);
    root.addEventListener('mouseleave', startAuto);

    startAuto();
});

// ===== COPIA PIX =====
document.addEventListener('DOMContentLoaded', function() {
    const btn = document.getElementById('copyPixBtn');
    const input = document.getElementById('pixKey');
    const toast = document.getElementById('pixToast');

    if (!btn || !input || !toast) return;

    async function copyPix() {
        const text = input.value.trim();
        try {
            // Tenta usar a API moderna
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                // Fallback elegante
                input.select();
                document.execCommand('copy');
                input.blur();
            }
            // Feedback visual no botão
            const old = btn.textContent;
            btn.textContent = 'Copiado!';
            btn.disabled = true;

            // Toast
            toast.classList.add('is-visible');
            setTimeout(() => {
                toast.classList.remove('is-visible');
                btn.textContent = old;
                btn.disabled = false;
            }, 1600);
        } catch (e) {
            const old = btn.textContent;
            btn.textContent = 'Falhou :(';
            setTimeout(() => btn.textContent = old, 1200);
            console.error('Erro ao copiar PIX:', e);
        }
    }

    btn.addEventListener('click', copyPix);
    // Permite copiar clicando no campo também
    input.addEventListener('click', copyPix);
});

// ===== FAQ =====
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.parentElement;
            const open = item.classList.contains('open');
            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
            if (!open) item.classList.add('open');
        });
    });
});
