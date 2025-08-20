const express = require('express');
const axios = require('axios');
const twilio = require('twilio');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Twilio WhatsApp configuration (Easier method)
// IMPORTANT: Replace these with your actual Twilio credentials
const TWILIO_ACCOUNT_SID = 'YOUR_TWILIO_ACCOUNT_SID_HERE';
const TWILIO_AUTH_TOKEN = 'YOUR_TWILIO_AUTH_TOKEN_HERE';
const TWILIO_WHATSAPP_NUMBER = 'whatsapp:+14155238886'; // Twilio sandbox number

const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Main route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Original redirect method (backup)
app.post('/send-whatsapp', (req, res) => {
    try {
        const { phoneNumbers, message } = req.body;
        
        if (!phoneNumbers || !message) {
            return res.status(400).json({
                success: false,
                error: 'Phone numbers and message are required'
            });
        }
        
        const phoneList = phoneNumbers.split('\n')
            .map(phone => phone.trim())
            .filter(phone => phone.length > 0);
        
        const validPhones = [];
        phoneList.forEach(phone => {
            const cleanPhone = phone.replace(/[^+\d]/g, '');
            const phoneRegex = /^\+[1-9]\d{1,14}$/;
            
            if (phoneRegex.test(cleanPhone)) {
                validPhones.push(cleanPhone);
            }
        });
        
        const whatsappUrls = validPhones.map(phone => {
            const encodedMessage = encodeURIComponent(message);
            return {
                phone: phone,
                url: `https://wa.me/${phone.replace('+', '')}?text=${encodedMessage}`
            };
        });
        
        res.json({
            success: true,
            data: {
                validPhones: validPhones.length,
                whatsappUrls: whatsappUrls
            },
            message: `Generated WhatsApp URLs for ${validPhones.length} valid numbers`
        });
        
    } catch (error) {
        console.error('Error processing WhatsApp request:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// NEW: Direct WhatsApp sending with Twilio
app.post('/send-whatsapp-direct', async (req, res) => {
    try {
        const { phoneNumbers, message } = req.body;
        
        if (!phoneNumbers || !message) {
            return res.status(400).json({
                success: false,
                error: 'Phone numbers and message are required'
            });
        }
        
        // Check if Twilio credentials are set
        if (TWILIO_ACCOUNT_SID === 'YOUR_TWILIO_ACCOUNT_SID_HERE' || TWILIO_AUTH_TOKEN === 'YOUR_TWILIO_AUTH_TOKEN_HERE') {
            return res.status(400).json({
                success: false,
                error: 'Please set up Twilio credentials first. Check server.js file lines 11-12.'
            });
        }
        
        const phoneList = phoneNumbers.split('\n')
            .map(phone => phone.trim())
            .filter(phone => phone.length > 0);
        
        const results = [];
        
        for (const phone of phoneList) {
            try {
                // Clean phone number
                let cleanPhone = phone.replace(/[^+\d]/g, '');
                if (!cleanPhone.startsWith('+')) {
                    // Assume Indian number if no country code
                    cleanPhone = '+91' + cleanPhone;
                }
                
                // Send via Twilio WhatsApp
                const twilioMessage = await client.messages.create({
                    body: message,
                    from: TWILIO_WHATSAPP_NUMBER,
                    to: `whatsapp:${cleanPhone}`
                });
                
                results.push({
                    phone: phone,
                    status: 'success',
                    sid: twilioMessage.sid,
                    twilioStatus: twilioMessage.status
                });
                
                // Add delay between messages
                await new Promise(resolve => setTimeout(resolve, 1000));
                
            } catch (error) {
                console.error(`Error sending to ${phone}:`, error);
                results.push({
                    phone: phone,
                    status: 'failed',
                    error: error.message
                });
            }
        }
        
        const successCount = results.filter(r => r.status === 'success').length;
        const failedCount = results.filter(r => r.status === 'failed').length;
        
        res.json({
            success: true,
            data: {
                totalSent: successCount,
                totalFailed: failedCount,
                results: results
            },
            message: `Sent ${successCount} messages directly, ${failedCount} failed`
        });
        
    } catch (error) {
        console.error('Error in direct WhatsApp sending:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error: ' + error.message
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'WhatsApp Direct Sender is running',
        timestamp: new Date().toISOString()
    });
});

app.listen(PORT, () => {
    console.log(`🚀 WhatsApp Direct Sender running on port ${PORT}`);
    console.log(`📱 Access the app at: http://localhost:${PORT}`);
    console.log(`⚠️  Don't forget to set up Twilio credentials in server.js lines 11-12!`);
});
