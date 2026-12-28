const AI_MODEL = 'gemini-3.5-flash-lite';

const DEPARTMENTS = [
    { id: 'dev', tone: 'friendly', name: 'Development Unit', to: '', need: 'Heads-up that the new hire is joining' },
    { id: 'ims', tone: 'direct', name: 'IMS', to: '', need: 'Create accounts and credentials' },
    { id: 'inventory', tone: 'direct', name: 'Inventory Management', to: '', need: 'Prepare a laptop' }
];

const TONES = {
    warm: 'Warm and welcoming, in plain words.',
    friendly: 'Friendly and brief.',
    direct: 'Direct and polite. State the request and the date it is needed by.',
    formal: 'Formal and respectful.',
    gentle: 'A gentle reminder that assumes good intent.',
    firm: 'Firm but polite. State what is blocked if this is not done.'
};