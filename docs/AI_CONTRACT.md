# WasurenAI AI integration

## Backend (add to the existing doPost)
```js
const body = JSON.parse(e.postData.contents);
if (String(body.action).indexOf('ai.') === 0) {
  return ContentService.createTextOutput(JSON.stringify(aiRoute(body)))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## Front end
```html
<script src="./shared.js"></script>
<script src="./ai-client.js"></script>
```
```js
const file = await fileToPayload(input.files[0]);
const details = await aiCall("ai.extractOffer", { file }, hrSession.idToken);
// show in an editable form, HR confirms, then:
const { emails } = await aiCall("ai.draftEmails", { details }, hrSession.idToken);
```

| Action | Send | Get back |
|---|---|---|
| ai.extractOffer | file | full_name, position, department, start_date, personal_email, signature_present, needs_review |
| ai.buildPlan | details | tasks, equipment, study_topics |
| ai.draftEmails | details | emails [department_id, department, to, subject, body] |
| ai.checkDocument | file, expectedType, expectedName | document_type, readable, matches_type, matches_name, problems |
| ai.askBoard | question, board (array of records) | answer |
