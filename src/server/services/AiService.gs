function filePart_(file) {
    const m = /^data:(application\/pdf|image\/png|image\/jpeg);base64,(.+)$/.exec((file && file.dataUrl) || '');
    if (!m) throw new Error('Upload a PDF, PNG or JPG file.');
    if (m[2].length > 14000000) throw new Error('File is too large (about 10 MB max).');
    return { inline_data: { mime_type: m[1], data: m[2] } };
}

const json_ = value => ({ text: JSON.stringify(value) });
const facts_ = d => ({
    full_name: d.full_name, position: d.position,
    department: d.department, start_date: d.start_date
});

function extractOffer_(body) {
    return gemini_(
        AI_PROMPTS.extractOffer,
        [filePart_(body.file)],
        obj_({
            full_name: SN, position: SN, department: SN, start_date: SN,
            personal_email: SN, signature_present: B, needs_review: list_(S)
        }));
}

function buildPlan_(body) {
    return gemini_(
        AI_PROMPTS.buildPlan,
        [json_(facts_(body.details))],
        obj_({
            tasks: list_(obj_({ title: S, owner: S, days_before_start: { type: 'INTEGER' }, reason: S })),
            equipment: list_(S), study_topics: list_(S)
        }));
}

function draftEmails_(body) {
    const wanted = DEPARTMENTS.map(d => ({ id: d.id, name: d.name, need: d.need }));
    const out = gemini_(
        AI_PROMPTS.draftEmails,
        [json_({ new_hire: facts_(body.details), departments: wanted })],
        obj_({ emails: list_(obj_({ department_id: S, subject: S, body: S })) }));
    return {
        emails: DEPARTMENTS.map(d => {
            const e = out.emails.filter(x => x.department_id === d.id)[0];
            if (!e) throw new Error('No draft for ' + d.name + '. Please try again.');
            return { department_id: d.id, department: d.name, to: d.to, subject: e.subject, body: e.body };
        })
    };
}

function checkDocument_(body) {
    return gemini_(
        AI_PROMPTS.checkDocument,
        [json_({ expected_type: body.expectedType, expected_name: body.expectedName }), filePart_(body.file)],
        obj_({ document_type: S, readable: B, matches_type: B, matches_name: B, problems: list_(S) }));
}

function askBoard_(body) {
    return gemini_(
        AI_PROMPTS.askBoard,
        [json_({ today: new Date().toISOString().slice(0, 10), board: body.board, question: body.question })],
        obj_({ answer: S }));
}