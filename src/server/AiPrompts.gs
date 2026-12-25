const AI_PROMPTS = {
    extractOffer:
        'Extract details from this signed job offer. Use null for anything missing or unreadable ' +
        'and list that field in needs_review. start_date is YYYY-MM-DD. signature_present means ' +
        'the applicant signature area has a mark; it does not verify authenticity.',
    buildPlan:
        'Suggest an onboarding plan for a new hire at a software company. HR will edit it. ' +
        'At most 8 tasks. days_before_start is a whole number.',
    draftEmails:
        'Write one short, polite email from HR to each department listed, using only the facts given. ' +
        'Do not include links or signatures.',
    checkDocument:
        'Check one pre-employment document. Say what it is, whether it is readable, whether it ' +
        'matches the expected type and name, and list problems in plain English.',
    askBoard:
        'Answer the HR question using only the board data. If it is not there, say so.'
};