function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function toGoogleDateTime(value, timezone) {
  const input = String(value || '').trim();
  if (!input) return '';
  if (/([zZ]|[+-]\d{2}:\d{2})$/.test(input)) return input;
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input) ? `${input}:00` : input;
  if (timezone === 'Asia/Tokyo') return `${withSeconds}+09:00`;
  return withSeconds;
}

async function getAccessToken() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google Calendar credentials are not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });

  const result = await response.json();
  if (!response.ok || !result.access_token) {
    throw new Error(result.error_description || result.error || 'Failed to refresh Google access token.');
  }

  return result.access_token;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return json(res, 405, { error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const slot = body.slot || {};
    const studentName = String(body.studentName || '').trim();
    const studentEmail = String(body.studentEmail || '').trim();
    const mentor = String(body.mentor || '').trim();
    const mentorEmail = String(body.mentorEmail || '').trim();
    const calendarId = process.env.GOOGLE_CALENDAR_ID;
    const timezone = String(slot.timezone || process.env.GOOGLE_CALENDAR_TIMEZONE || 'Asia/Tokyo').trim();

    if (!calendarId) {
      throw new Error('GOOGLE_CALENDAR_ID is not configured.');
    }
    if (!studentName || !studentEmail || !slot.start || !slot.end || !mentorEmail) {
      return json(res, 400, { error: 'Missing required booking fields.' });
    }

    const attendees = Array.from(new Set([studentEmail, mentorEmail].filter(Boolean))).map((email) => ({ email }));

    const accessToken = await getAccessToken();
    const requestId = String(body.requestId || `booking-${Date.now()}`).trim();

    const eventPayload = {
      summary: `内定者面談 | ${studentName}`,
      description: [
        `学生名: ${studentName}`,
        body.course ? `コース: ${body.course}` : '',
        mentor ? `推奨社員: ${mentor}` : '',
        body.note ? `学生メモ: ${body.note}` : ''
      ].filter(Boolean).join('\n'),
      start: {
        dateTime: toGoogleDateTime(slot.start, timezone),
        timeZone: timezone
      },
      end: {
        dateTime: toGoogleDateTime(slot.end, timezone),
        timeZone: timezone
      },
      attendees,
      conferenceData: {
        createRequest: {
          requestId,
          conferenceSolutionKey: { type: 'hangoutsMeet' }
        }
      }
    };

    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(eventPayload)
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result?.error?.message || 'Failed to create calendar event.');
    }

    return json(res, 200, {
      status: 'created',
      eventId: result.id,
      eventLink: result.htmlLink || '',
      meetLink: result.hangoutLink || result.conferenceData?.entryPoints?.find((item) => item.entryPointType === 'video')?.uri || ''
    });
  } catch (error) {
    return json(res, 500, { error: error.message || 'Unexpected server error' });
  }
};
