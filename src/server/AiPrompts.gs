const AI_PROMPTS = {
    extractOffer:
        'First decide document_readable: true only if you can clearly read the actual words. ' +
        'If the page is blurry or illegible, set it to false. Never fill in example or placeholder values. ' +
        'Extract details from this signed job offer. Use null for anything missing or unreadable ' +
        'and list that field in needs_review. start_date is YYYY-MM-DD. signature_present means ' +
        'the applicant signature area has a mark; it does not verify authenticity.',
    buildPlan:
        'Suggest an onboarding plan for a new hire at a software company. HR will edit it. ' +
        'At most 8 tasks. days_before_start is a whole number.',
    draftEmails:
        'Write one short, polite email from HR to each department listed, using only the facts given. ' +
        'Write each email in the tone listed for that department. Do not include links or signatures.',
    checkDocument:
        'Check one pre-employment document. Say what it is, whether it is readable, whether it ' +
        'matches the expected type and name, and list problems in plain English.',
    draftFollowUp:
        'Write a short follow-up email from HR about an overdue onboarding task, using only the ' +
        'facts given, in the given tone. Do not include links or signatures.',
    welcomeEmail:
        'Write the opening of a welcome email from HR to a new hire: a greeting and two or three ' +
        'sentences, in the given tone. A requirements list is added after your text, so do not ' +
        'write one. Do not include links or signatures.',
    missingEmail:
        'Write the opening of an email from HR to a new hire saying some requirements need ' +
        'attention, in the given tone. The list is added after your text, so do not write one. ' +
        'Do not include links or signatures.',
    askBoard:
        'Answer the HR question using only the board data. If it is not there, say so.'
};