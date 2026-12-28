const AI_MOCKS = {
    "ai.extractOffer": {
        full_name: "Juan Dela Cruz", position: "Junior Developer", department: "Development",
        start_date: "2027-02-01", personal_email: null, signature_present: true, needs_review: ["personal_email"]
    },
    "ai.buildPlan": {
        tasks: [{ title: "Create company account", owner: "IMS", days_before_start: 3, reason: "Needed on day one" }],
        equipment: ["Laptop"], study_topics: ["Basic algorithms"]
    },
    "ai.draftEmails": {
        emails: [{
            department_id: "ims", department: "IMS", to: "", subject: "Account request",
            body: "Please create accounts for Juan Dela Cruz."
        }]
    },
    "ai.checkDocument": { document_type: "Valid ID", readable: true, matches_type: true, matches_name: true, problems: [] },
    "ai.askBoard": { answer: "Juan Dela Cruz is waiting on a laptop." },
    "ai.draftFollowUp": { subject: "Reminder: laptop", body: "Just a reminder about the laptop." },
    "ai.welcomeEmail": { to: "", subject: "Welcome, Juan!", body: "Hi Juan, welcome!\n\n- Valid ID" },
    "ai.missingEmail": { subject: "A few requirements to finish", body: "Hi Juan,\n\n- Valid ID: not yet received" }
};

async function aiCall(action, payload = {}, idToken = "") {
    if (!window.WASUREN_CONFIG.APPS_SCRIPT_URL) return structuredClone(AI_MOCKS[action]);
    const res = await apiCall(action, payload, idToken);
    if (!res.ok) throw new Error(res.error || "AI request failed.");
    return res.data;
}