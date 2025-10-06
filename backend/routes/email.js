router.post('/send', async (req, res) => {
    const { subject, message, recipients } = req.body;

    if (!subject || !message || !recipients) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        const transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: {
                user: process.env.EMAIL_USER || 'swathidumpa2004@gmail.com',
                pass: process.env.EMAIL_PASS || 'taqyibfgacjtzbbb'
            },
            tls: {
                rejectUnauthorized: false 
            }
        });

        
        await transporter.verify(function(error, success) {
            if (error) {
                console.log('Server verification error:', error);
                throw error;
            }
            console.log('Server is ready to take our messages');
        });

        const mailOptions = {
            from: `"StoreFriend" <${process.env.EMAIL_USER}>`,
            to: Array.isArray(recipients) ? recipients.join(',') : recipients,
            subject: subject,
            text: message,
            html: `<p>${message.replace(/\n/g, '<br>')}</p>`
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Message sent:', info.messageId);
        res.json({ success: true, messageId: info.messageId });
        
    } catch (error) {
        console.error('Full error:', error);
        res.status(500).json({ 
            error: 'Failed to send email',
            details: error.message,
            fullError: process.env.NODE_ENV === 'development' ? error : undefined
        });
    }
});