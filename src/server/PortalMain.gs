/** Portal-only Apps Script entry point for the separate spreadsheet project. */
function doPost(e) {
    let result;
    let body = {};
    try {
        const params = e && e.parameter ? e.parameter : {};
        body = params.payload
            ? JSON.parse(params.payload)
            : JSON.parse(e && e.postData ? e.postData.contents : '{}');
        if (String(body.action || '').indexOf('portal.') !== 0) {
            throw new Error('Unknown portal action.');
        }
        result = portalRoute(body);
    } catch (err) {
        result = { ok: false, error: String(err.message || err) };
    }
    const params = e && e.parameter ? e.parameter : {};
    if (params.bridge === '1') {
        const message = JSON.stringify({ nonce: body.nonce || '', result: result }).replace(/</g, '\\u003c');
        return HtmlService.createHtmlOutput('<script>top.postMessage(' + message + ', "*");</script>')
            .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
    return ContentService.createTextOutput(JSON.stringify({ ok: true, service: 'WasurenAI Portal API' }))
        .setMimeType(ContentService.MimeType.JSON);
}
