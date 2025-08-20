// Get DOM elements
const openModalBtn = document.getElementById('openModalBtn');
const modal = document.getElementById('messageModal');
const closeBtn = document.querySelector('.close');
const sendBtn = document.getElementById('sendBtn');
const phoneNumbers = document.getElementById('phoneNumbers');
const messageInput = document.getElementById('message');
const result = document.getElementById('result');

// Open modal
openModalBtn.addEventListener('click', function() {
    modal.style.display = 'block';
    result.innerHTML = '';
    result.className = 'result';
});

// Close modal
closeBtn.addEventListener('click', function() {
    modal.style.display = 'none';
});

window.addEventListener('click', function(event) {
    if (event.target === modal) {
        modal.style.display = 'none';
    }
});

// Send messages
sendBtn.addEventListener('click', async function() {
    const phones = phoneNumbers.value.trim();
    const message = messageInput.value.trim();
    
    if (!phones) {
        showResult('Please enter at least one phone number!', 'error');
        return;
    }
    
    if (!message) {
        showResult('Please enter a message!', 'error');
        return;
    }
    
    // Check if user wants direct sending
    const methodSelect = document.getElementById('methodSelect');
    if (methodSelect && methodSelect.value === 'direct') {
        await sendDirectMessages(phones, message);
    } else {
        sendRedirectMessages(phones, message);
    }
});

// NEW: Direct message sending
async function sendDirectMessages(phones, message) {
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<span class="loading"></span>Sending directly to WhatsApp...';
    
    try {
        const response = await fetch('/send-whatsapp-direct', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phoneNumbers: phones,
                message: message
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            let resultHtml = `✅ ${data.message}`;
            
            if (data.data.results && data.data.results.length > 0) {
                resultHtml += '<div class="message-details"><h4>📊 Detailed Status:</h4>';
                data.data.results.forEach(result => {
                    if (result.status === 'success') {
                        resultHtml += `<p>✅ ${result.phone}: Message sent successfully (ID: ${result.sid})</p>`;
                    } else {
                        resultHtml += `<p>❌ ${result.phone}: Failed - ${result.error}</p>`;
                    }
                });
                resultHtml += '</div>';
            }
            
            showResult(resultHtml, 'success');
        } else {
            showResult(`❌ Error: ${data.error}`, 'error');
        }
        
    } catch (error) {
        console.error('Error sending direct messages:', error);
        showResult('❌ Failed to send messages directly. Please check your internet connection.', 'error');
    } finally {
        resetButton();
    }
}

// Original redirect method
function sendRedirectMessages(phones, message) {
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<span class="loading"></span>Opening WhatsApp...';
    
    const phoneList = phones.split('\n')
        .map(phone => phone.trim())
        .filter(phone => phone.length > 0);
    
    let successCount = 0;
    
    phoneList.forEach((phone, index) => {
        const cleanPhone = phone.replace(/[^+\d]/g, '');
        
        if (isValidPhoneNumber(cleanPhone)) {
            const encodedMessage = encodeURIComponent(message);
            const whatsappURL = `https://wa.me/${cleanPhone.replace('+', '')}?text=${encodedMessage}`;
            
            setTimeout(() => {
                window.open(whatsappURL, '_blank');
                successCount++;
                
                if (index === phoneList.length - 1) {
                    setTimeout(() => {
                        showResult(`✅ Opened WhatsApp for ${successCount} number(s)! Please send manually in each tab.`, 'success');
                        resetButton();
                    }, 1000);
                }
            }, index * 2000);
        }
    });
}

function isValidPhoneNumber(phone) {
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
}

function showResult(message, type) {
    result.innerHTML = message;
    result.className = `result ${type}`;
}

function resetButton() {
    sendBtn.disabled = false;
    sendBtn.innerHTML = '📤 Send Messages';
}

// Auto-resize textareas
phoneNumbers.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
});

messageInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
});
