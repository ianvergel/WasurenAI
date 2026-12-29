function aiRoute(body) {
    try {
        requireHr_(body.idToken);
        return { ok: true, data: aiRun_(body) };
    } catch (err) {
        return { ok: false, error: String(err.message || err) };
    }
}

function aiFromPage(body) {
    const email = Session.getActiveUser().getEmail().toLowerCase();
    const allowed = (PropertiesService.getScriptProperties().getProperty('HR_EMAILS') || '')
        .toLowerCase().split(',').map(s => s.trim());
    if (!email || allowed.indexOf(email) === -1) throw new Error('Not allowed: ' + email);
    return aiRun_(body);
}

function aiRun_(body) {
    const handlers = {
        'ai.extractOffer': extractOffer_,
        'ai.buildPlan': buildPlan_,
        'ai.draftEmails': draftEmails_,
        'ai.checkDocument': checkDocument_,
        'ai.askBoard': askBoard_,
        'ai.draftFollowUp': draftFollowUp_,
        'ai.welcomeEmail': welcomeEmail_,
        'ai.missingEmail': missingEmail_
    };
    if (typeof saveOffer_ === 'function') handlers['ai.saveOffer'] = saveOffer_;
    const handler = handlers[body.action];
    if (!handler) throw new Error('Unknown action: ' + body.action);
    return handler(body);
}

function requireHr_(idToken) {
    const props = PropertiesService.getScriptProperties();
    const res = UrlFetchApp.fetch(
        'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken || ''),
        { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('Please sign in again.');
    const t = JSON.parse(res.getContentText());
    const allowed = (props.getProperty('HR_EMAILS') || '').toLowerCase().split(',').map(s => s.trim());
    if (t.aud !== props.getProperty('OAUTH_CLIENT_ID') || String(t.email_verified) !== 'true' ||
        allowed.indexOf(String(t.email).toLowerCase()) === -1) {
        throw new Error('This account is not allowed to use HR features.');
    }
}