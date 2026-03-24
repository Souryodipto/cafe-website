const nodemailer = require('nodemailer');

// Create transporter based on environment
const createTransporter = () => {
  if (process.env.SENDGRID_API_KEY && process.env.SENDGRID_API_KEY !== 'your_sendgrid_key') {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY
      }
    });
  }

  // Dev mode: log emails to console
  return null;
};

// Format currency
const formatCurrency = (amount, currency = 'INR') => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency] || currency} ${amount.toFixed(2)}`;
};

// Generate receipt HTML
const generateReceiptHTML = (order, restaurant) => {
  const itemRows = order.items.map(item => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${item.name}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unitPrice, restaurant.currency)}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unitPrice * item.quantity, restaurant.currency)}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: ${restaurant.brandColor || '#E11D48'}; padding: 30px; text-align: center; color: white;">
            ${restaurant.logo ? `<img src="${restaurant.logo}" alt="${restaurant.name}" style="width: 60px; height: 60px; border-radius: 50%; margin-bottom: 10px; object-fit: cover;">` : ''}
            <h1 style="margin: 0; font-size: 24px;">${restaurant.name}</h1>
            <p style="margin: 5px 0 0; opacity: 0.9;">Order Receipt</p>
          </div>
          
          <!-- Greeting -->
          <div style="padding: 24px;">
            <p style="font-size: 16px; color: #333;">Thank you for your order, <strong>${order.customerName}</strong>! 🎉</p>
            
            <!-- Order Info -->
            <div style="background: #f9fafb; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #555;">
                <tr><td style="padding: 4px 0;"><strong>Restaurant:</strong></td><td style="text-align: right;">${restaurant.name}</td></tr>
                <tr><td style="padding: 4px 0;"><strong>Table:</strong></td><td style="text-align: right;">${order.tableName || 'Table ' + order.tableNumber}</td></tr>
                <tr><td style="padding: 4px 0;"><strong>Order ID:</strong></td><td style="text-align: right;">#${order.orderNumber}</td></tr>
                <tr><td style="padding: 4px 0;"><strong>Date & Time:</strong></td><td style="text-align: right;">${new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}</td></tr>
              </table>
            </div>
            
            <!-- Items Table -->
            <h3 style="color: #333; margin-top: 24px;">Order Summary</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <thead>
                <tr style="color: #888;">
                  <th style="text-align: left; padding: 8px 0; border-bottom: 2px solid #eee;">Item</th>
                  <th style="text-align: center; padding: 8px 0; border-bottom: 2px solid #eee;">Qty</th>
                  <th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #eee;">Price</th>
                  <th style="text-align: right; padding: 8px 0; border-bottom: 2px solid #eee;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
              </tbody>
            </table>
            
            <!-- Totals -->
            <div style="margin-top: 16px; text-align: right; font-size: 14px;">
              <p style="margin: 4px 0; color: #555;">Subtotal: ${formatCurrency(order.subtotal, restaurant.currency)}</p>
              <p style="margin: 4px 0; color: #555;">Taxes (${restaurant.taxPercent}%): ${formatCurrency(order.taxAmount, restaurant.currency)}</p>
              <p style="margin: 8px 0 0; font-size: 18px; font-weight: bold; color: #333;">Total Paid: ${formatCurrency(order.totalAmount, restaurant.currency)}</p>
            </div>
            
            <!-- Payment Info -->
            <div style="background: #ecfdf5; border-radius: 8px; padding: 12px; margin: 16px 0; text-align: center;">
              <span style="color: #059669; font-weight: 600;">✅ Payment Confirmed</span>
              <span style="color: #888; margin-left: 8px;">via ${order.paymentMethod}</span>
            </div>
            
            <!-- Custom Message -->
            ${restaurant.customMessage ? `
              <div style="border-top: 1px solid #eee; margin-top: 24px; padding-top: 16px; text-align: center; color: #666; font-style: italic;">
                <p>"${restaurant.customMessage}"</p>
                <p style="color: #999;">— ${restaurant.name} Team</p>
              </div>
            ` : ''}
          </div>
          
          <!-- Footer -->
          <div style="background: #f9fafb; padding: 16px; text-align: center; font-size: 12px; color: #999;">
            Powered by ${process.env.PLATFORM_NAME || 'QR Dine'}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Generate plain text version
const generateReceiptText = (order, restaurant) => {
  const items = order.items.map(item => 
    `  ${item.name} × ${item.quantity}  ${formatCurrency(item.unitPrice * item.quantity, restaurant.currency)}`
  ).join('\n');

  return `
ORDER RECEIPT — ${restaurant.name}

Thank you for your order, ${order.customerName}!

Restaurant: ${restaurant.name}
Table: ${order.tableName || 'Table ' + order.tableNumber}
Order ID: #${order.orderNumber}
Date: ${new Date(order.createdAt).toLocaleString()}

ORDER SUMMARY:
${items}

Subtotal: ${formatCurrency(order.subtotal, restaurant.currency)}
Taxes (${restaurant.taxPercent}%): ${formatCurrency(order.taxAmount, restaurant.currency)}
Total Paid: ${formatCurrency(order.totalAmount, restaurant.currency)}

Payment: ✅ Confirmed via ${order.paymentMethod}

${restaurant.customMessage || ''}
— ${restaurant.name} Team

Powered by ${process.env.PLATFORM_NAME || 'QR Dine'}
  `.trim();
};

// Send receipt email with retry logic
const sendReceiptEmail = async (order, restaurant, maxRetries = 3) => {
  const transporter = createTransporter();
  
  if (!transporter) {
    console.log('📧 [DEV MODE] Email receipt for order #' + order.orderNumber);
    console.log('   To:', order.customerEmail);
    console.log('   Restaurant:', restaurant.name);
    console.log('   Total:', formatCurrency(order.totalAmount, restaurant.currency));
    return { success: true, dev: true };
  }

  const mailOptions = {
    from: `"${process.env.PLATFORM_NAME || 'QR Dine'}" <${process.env.FROM_EMAIL}>`,
    replyTo: restaurant.email,
    to: order.customerEmail,
    subject: `Your Order Receipt — ${restaurant.name} (#${order.orderNumber})`,
    html: generateReceiptHTML(order, restaurant),
    text: generateReceiptText(order, restaurant)
  };

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await transporter.sendMail(mailOptions);
      console.log(`📧 Receipt sent to ${order.customerEmail} for order #${order.orderNumber}`);
      return { success: true };
    } catch (error) {
      console.error(`📧 Email attempt ${attempt}/${maxRetries} failed:`, error.message);
      if (attempt === maxRetries) {
        return { success: false, error: error.message };
      }
      // Wait before retry: 1s, 2s, 4s
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
    }
  }
};

module.exports = { sendReceiptEmail, generateReceiptHTML, formatCurrency };
