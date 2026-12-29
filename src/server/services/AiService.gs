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

const tone_ = (choice, fallback) => TONES.hasOwnProperty(choice) ? TONES[choice] : TONES[fallback];
const emailSchema_ = () => obj_({ subject: S, body: S });
const bullets_ = items => items.map(x => '- ' + x).join('\n');

function extractOffer_(body) {
    const data = gemini_(AI_PROMPTS.extractOffer, [filePart_(body.file)],
        obj_({
            document_readable: B,
            full_name: SN, position: SN, department: SN, start_date: SN,
            personal_email: SN, signature_present: B, needs_review: list_(S)
        }));
    if (!data.document_readable) {
        const fields = ['full_name', 'position', 'department', 'start_date', 'personal_email'];
        fields.forEach(f => data[f] = null);
        data.signature_present = false;
        data.needs_review = fields.concat('signature_present');
    }
    return data;
}

function buildPlan_(body) {
    return gemini_(AI_PROMPTS.buildPlan, [json_(facts_(body.details))],
        obj_({
            tasks: list_(obj_({ title: S, owner: S, days_before_start: { type: 'INTEGER' }, reason: S })),
            equipment: list_(S), study_topics: list_(S)
        }));
}

function draftEmails_(body) {
    const chosen = body.tones || {};
    const wanted = DEPARTMENTS.map(d => ({
        id: d.id, name: d.name, need: d.need, tone: tone_(chosen[d.id], d.tone)
    }));
    const out = gemini_(AI_PROMPTS.draftEmails,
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
    return gemini_(AI_PROMPTS.checkDocument,
        [json_({ expected_type: body.expectedType, expected_name: body.expectedName }), filePart_(body.file)],
        obj_({ document_type: S, readable: B, matches_type: B, matches_name: B, problems: list_(S) }));
}

function askBoard_(body) {
    const today = Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd');
    return gemini_(AI_PROMPTS.askBoard,
        [json_({ today: today, board: body.board, question: body.question })],
        obj_({ answer: S }));
}

function draftFollowUp_(body) {
    const fallback = Number(body.reminderNumber) > 1 ? 'firm' : 'gentle';
    return gemini_(AI_PROMPTS.draftFollowUp,
        [json_({
            new_hire: body.newHire, task: body.task, department: body.department,
            due_date: body.dueDate, blocks: body.blocks, tone: tone_(body.tone, fallback)
        })],
        emailSchema_());
}

function welcomeEmail_(body) {
    const requirements = body.requirements || [];
    const topics = body.studyTopics || [];
    if (!requirements.length) throw new Error('Add at least one requirement.');
    const out = gemini_(AI_PROMPTS.welcomeEmail,
        [json_({ new_hire: facts_(body.details), tone: tone_(body.tone, 'warm') })],
        emailSchema_());
    // Code adds the lists so the AI cannot drop or invent a requirement.
    let text = out.body + '\n\nPlease prepare these requirements:\n' + bullets_(requirements);
    if (topics.length) text += '\n\nTopics to review:\n' + bullets_(topics);
    return { to: body.details.personal_email || '', subject: out.subject, body: text };
}

function missingEmail_(body) {
    const items = (body.missing || []).map(name => name + ': not yet received');
    (body.results || []).forEach(r => {
        if (r.readable && r.matches_type && r.matches_name) return;
        const why = (r.problems || []).join('; ') || 'please send a clearer or correct copy';
        items.push(r.expectedType + ': ' + why);
    });
    if (!items.length) throw new Error('Nothing is missing.');
    const out = gemini_(AI_PROMPTS.missingEmail,
        [json_({ first_name: body.firstName, tone: tone_(body.tone, 'warm') })],
        emailSchema_());
    return { subject: out.subject, body: out.body + '\n\n' + bullets_(items) };
}

function saveOffer_(body) {
    const part = filePart_(body.file).inline_data;
    const folderId = PropertiesService.getScriptProperties().getProperty('OFFER_FOLDER_ID');
    const blob = Utilities.newBlob(Utilities.base64Decode(part.data), part.mime_type, body.file.name);
    const saved = DriveApp.getFolderById(folderId).createFile(blob);
    return { id: saved.getId(), url: saved.getUrl() };
}