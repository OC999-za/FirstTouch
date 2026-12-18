const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const sendPasswordResetEmail = async (email, resetLink) => {
    await transporter.sendMail({
        from: `"FirstTouch Support" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Reset Your FirstTouch Password",
        html: `
            <h2>Password Reset Request</h2>

            <p>You requested to reset your password.</p>

            <p>Click the link below to create a new password:</p>

            <a href="${resetLink}">
                Reset Password
            </a>

            <p>This link expires in 1 hour.</p>

            <p>If you didn't request this, you can safely ignore this email.</p>
        `,
    });
};



const sendTemporaryPasswordEmail = async (email, temporaryPassword) => {
    await transporter.sendMail({
        from: `"FirstTouch Support" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Welcome to FirstTouch - Your Account Has Been Created",
        html: `
            <h2>Welcome to FirstTouch!</h2>

            <p>Your player account has been created successfully by your coach.</p>

            <p><strong>Email:</strong> ${email}</p>

            <p><strong>Temporary Password:</strong></p>

            <h2 style="color:#2563eb;">${temporaryPassword}</h2>

            <p>
                You can use this password to log into your account immediately.
            </p>

            <p>
                For security, we recommend changing your password after your first login,
                although you may keep this password if you wish.
            </p>

            <br>

            <p>Thank you,</p>
            <p><strong>FirstTouch Team</strong></p>
        `,
    });
};



module.exports = {
    sendPasswordResetEmail,
    sendTemporaryPasswordEmail,
};

