function doPost(e) {
    const body = JSON.parse(e.postData.contents);
    const result = String(body.action).indexOf('ai.') === 0
        ? aiRoute(body)
        : { ok: false, error: 'Unknown action' };
    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
}