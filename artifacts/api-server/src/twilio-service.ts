/**
 * Twilio SMS and WhatsApp Service
 * Handles sending SMS and WhatsApp messages via Twilio API
 */

interface TwilioConfig {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
}

interface TwilioApiError {
  message?: string;
}

interface TwilioMessageResponse {
  sid: string;
}

function getTwilioConfig(): TwilioConfig {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !phoneNumber) {
    throw new Error('Twilio credentials not configured. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER environment variables.');
  }

  return { accountSid, authToken, phoneNumber };
}

export async function sendSMS(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const config = getTwilioConfig();
    
    const { parsePhoneNumber, isValidPhoneNumber } = await import('libphonenumber-js');
    
    if (!isValidPhoneNumber(to)) {
      throw new Error('Invalid phone number format. Phone number must include country code (e.g., +61412345678).');
    }
    
    const parsedNumber = parsePhoneNumber(to);
    const formattedNumber = parsedNumber.number as string;
    
    console.log('[Twilio SMS] Sending SMS', { 
      to: formattedNumber, 
      from: config.phoneNumber,
      messageLength: message.length 
    });
    
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: formattedNumber,
          From: config.phoneNumber,
          Body: message,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json() as TwilioApiError;
      console.error('[Twilio SMS] Error:', errorData);
      throw new Error(errorData.message || 'Failed to send SMS');
    }

    const data = await response.json() as TwilioMessageResponse;
    console.log('[Twilio SMS] Success:', { messageId: data.sid });
    
    return {
      success: true,
      messageId: data.sid,
    };
  } catch (error: any) {
    console.error('[Twilio SMS] Error:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

export async function sendWhatsApp(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const config = getTwilioConfig();
    
    const { parsePhoneNumber, isValidPhoneNumber } = await import('libphonenumber-js');
    
    if (!isValidPhoneNumber(to)) {
      throw new Error('Invalid phone number format. Phone number must include country code (e.g., +61412345678).');
    }
    
    const parsedNumber = parsePhoneNumber(to);
    const formattedNumber = parsedNumber.number as string;
    
    console.log('[Twilio WhatsApp] Sending WhatsApp message', { 
      to: `whatsapp:${formattedNumber}`, 
      from: `whatsapp:${config.phoneNumber}`,
      messageLength: message.length 
    });
    
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: `whatsapp:${formattedNumber}`,
          From: `whatsapp:${config.phoneNumber}`,
          Body: message,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json() as TwilioApiError;
      console.error('[Twilio WhatsApp] Error:', errorData);
      throw new Error(errorData.message || 'Failed to send WhatsApp message');
    }

    const data = await response.json() as TwilioMessageResponse;
    console.log('[Twilio WhatsApp] Success:', { messageId: data.sid });
    
    return {
      success: true,
      messageId: data.sid,
    };
  } catch (error: any) {
    console.error('[Twilio WhatsApp] Error:', error);
    return {
      success: false,
      error: error.message || 'Failed to send WhatsApp message',
    };
  }
}
