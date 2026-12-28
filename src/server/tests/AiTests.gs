function testAi() {
    const details = {
        full_name: 'Juan Dela Cruz', position: 'Junior Developer',
        department: 'Development', start_date: '2027-02-01'
    };
    console.log(JSON.stringify(buildPlan_({ details: details }), null, 2));
    console.log(JSON.stringify(draftEmails_({ details: details }), null, 2));
}

function speedTest() {
    const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash'].forEach(model => {
        const start = Date.now();
        const res = UrlFetchApp.fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
            method: 'post',
            contentType: 'application/json',
            headers: { 'x-goog-api-key': key },
            muteHttpExceptions: true,
            payload: JSON.stringify({
                contents: [{ parts: [{ text: 'Reply with the word OK.' }] }],
                generationConfig: { thinkingConfig: { thinkingLevel: 'low' } }
            })
        });
        console.log(model + ' | HTTP ' + res.getResponseCode() + ' | ' + (Date.now() - start) / 1000 + ' s');
        if (res.getResponseCode() !== 200) console.log(res.getContentText().slice(0, 500));
    });
}

function listModels() {
    const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
        { headers: { 'x-goog-api-key': key } });
    console.log(JSON.parse(res.getContentText()).models.map(m => m.name).join('\n'));
}