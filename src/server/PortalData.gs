const PORTAL_BOOTSTRAP_ADMINS = [
    'krisper.caro@awsys-i.com',
    'ian.canete@awsys-i.com',
    'erl.montano@awsys-i.com'
];
const PORTAL_DEMO_EMAIL = 'demo.user@awsys-i.com';
const PORTAL_OAUTH_CLIENT_ID = '411862982151-iar3ckis7qicjfucc61j938lt8nghoql.apps.googleusercontent.com';
const PORTAL_HEADERS = {
    Roles: ['Email', 'Role', 'UpdatedAt'],
    Departments: ['Department', 'Email', 'UpdatedAt'],
    UserTasks: ['TaskId', 'Department', 'Title', 'Description', 'AssignedTo', 'CreatedBy', 'CreatedAt', 'Done', 'CompletedAt']
};

function portalRoute(body) {
    try {
        const result = portalDispatch_(body || {});
        return { ok: true, data: result };
    } catch (err) {
        return { ok: false, error: String(err.message || err) };
    }
}

function portalDispatch_(body) {
    const actor = portalActor_(body);
    const action = String(body.action || '');
    if (action === 'portal.bootstrap') {
        const out = { email: actor.email, role: actor.role, demo: !!actor.demo };
        if (actor.role === 'admin' || actor.role === 'hr') out.manager = portalManagerData_();
        return out;
    }
    if (action === 'portal.manager.data') {
        portalRequireManager_(actor);
        return portalManagerData_();
    }
    if (action === 'portal.roles.save') {
        portalRequireAdmin_(actor);
        return portalSaveRole_(body.email, body.role);
    }
    if (action === 'portal.departments.save') {
        portalRequireManager_(actor);
        return portalSaveDepartment_(body.department, actor.email);
    }
    if (action === 'portal.tasks.create') {
        portalRequireManager_(actor);
        return portalCreateUserTask_(body.task, actor.email);
    }
    if (action === 'portal.tasks.mine') {
        return { tasks: portalListUserTasks_(actor.email) };
    }
    if (action === 'portal.tasks.done') {
        return portalSetUserTaskDone_(body.taskId, body.done, actor.email);
    }
    throw new Error('Unknown portal action: ' + action);
}

function portalActor_(body) {
    const requestedEmail = String(body.email || '').trim().toLowerCase();
    if (body.demo === true && requestedEmail === PORTAL_DEMO_EMAIL) {
        return { email: PORTAL_DEMO_EMAIL, role: 'user', demo: true };
    }

    const token = String(body.idToken || '');
    if (!token) throw new Error('Sign in again to continue.');
    const response = UrlFetchApp.fetch(
        'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
        { muteHttpExceptions: true });
    if (response.getResponseCode() !== 200) throw new Error('Your Google sign-in expired. Sign in again.');
    const info = JSON.parse(response.getContentText());
    const props = PropertiesService.getScriptProperties();
    const clientId = props.getProperty('OAUTH_CLIENT_ID') || PORTAL_OAUTH_CLIENT_ID;
    const allowedDomain = (props.getProperty('ALLOWED_EMAIL_DOMAIN') || 'awsys-i.com').toLowerCase();
    const email = String(info.email || '').trim().toLowerCase();
    if (info.aud !== clientId || String(info.email_verified) !== 'true' || email.split('@')[1] !== allowedDomain) {
        throw new Error('Use a verified @' + allowedDomain + ' Google account.');
    }
    return { email: email, role: portalRoleForEmail_(email), demo: false };
}

function portalSpreadsheet_() {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty('PORTAL_SPREADSHEET_ID');
    if (id) return SpreadsheetApp.openById(id);
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) {
        props.setProperty('PORTAL_SPREADSHEET_ID', active.getId());
        portalEnsureSheets_(active);
        return active;
    }
    const created = SpreadsheetApp.create('WasurenAI Portal Database');
    props.setProperty('PORTAL_SPREADSHEET_ID', created.getId());
    portalEnsureSheets_(created);
    return created;
}

/**
 * Run once from the Apps Script editor to initialize the portal tabs in the
 * existing spreadsheet. This setup helper never creates a new spreadsheet.
 * For a standalone Apps Script project, set PORTAL_SPREADSHEET_ID first.
 */
function setupPortalSheets() {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty('PORTAL_SPREADSHEET_ID');
    const book = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
    if (!book) {
        throw new Error('Open this script from the target spreadsheet or set PORTAL_SPREADSHEET_ID to that spreadsheet ID.');
    }
    if (!id) props.setProperty('PORTAL_SPREADSHEET_ID', book.getId());
    portalEnsureSheets_(book);
    Logger.log('Portal tabs are ready in: ' + book.getUrl());
    return 'Portal tabs are ready in ' + book.getName();
}

function portalEnsureSheets_(book) {
    Object.keys(PORTAL_HEADERS).forEach(name => {
        let sheet = book.getSheetByName(name);
        if (!sheet) sheet = book.insertSheet(name);
        const headers = PORTAL_HEADERS[name];
        if (sheet.getLastRow() === 0) {
            sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            sheet.setFrozenRows(1);
        } else {
            const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
            if (headers.some((header, i) => current[i] !== header)) {
                throw new Error('The ' + name + ' sheet has unexpected headers. Please use a dedicated portal spreadsheet.');
            }
        }
    });
}

function portalSheet_(name) {
    const book = portalSpreadsheet_();
    portalEnsureSheets_(book);
    return book.getSheetByName(name);
}

function portalRows_(name) {
    const sheet = portalSheet_(name);
    const lastRow = sheet.getLastRow();
    return lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, PORTAL_HEADERS[name].length).getValues();
}

function portalBootstrapAdmins_() {
    const configured = PropertiesService.getScriptProperties().getProperty('PORTAL_ADMIN_EMAILS');
    const fromProperty = configured ? configured.split(',').map(email => email.trim().toLowerCase()).filter(Boolean) : [];
    return [...new Set(PORTAL_BOOTSTRAP_ADMINS.concat(fromProperty))];
}

function portalRoleForEmail_(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (portalBootstrapAdmins_().indexOf(normalized) !== -1) return 'admin';
    const row = portalRows_('Roles').find(item => String(item[0]).toLowerCase() === normalized);
    return row && ['admin', 'hr', 'user'].indexOf(String(row[1]).toLowerCase()) !== -1
        ? String(row[1]).toLowerCase() : 'user';
}

function portalRequireManager_(actor) {
    if (actor.role !== 'admin' && actor.role !== 'hr') throw new Error('HR or admin access is required.');
}

function portalRequireAdmin_(actor) {
    if (actor.role !== 'admin') throw new Error('Admin access is required.');
}

function portalManagerData_() {
    const roles = {};
    portalRows_('Roles').forEach(row => {
        const email = String(row[0] || '').toLowerCase();
        const role = String(row[1] || '').toLowerCase();
        if (email && ['admin', 'hr', 'user'].indexOf(role) !== -1) roles[email] = role;
    });
    portalBootstrapAdmins_().forEach(email => { roles[email] = 'admin'; });
    roles[PORTAL_DEMO_EMAIL] = 'user';

    const departments = {};
    portalRows_('Departments').forEach(row => {
        const name = String(row[0] || '').trim();
        if (!name) return;
        if (!departments[name]) departments[name] = { name: name, users: [] };
        const email = String(row[1] || '').trim().toLowerCase();
        if (email && departments[name].users.indexOf(email) === -1) departments[name].users.push(email);
    });
    const departmentList = Object.keys(departments).sort().map(name => departments[name]);
    return {
        roles: roles,
        departments: departmentList,
        userTasks: portalListAllUserTasks_(),
        spreadsheetUrl: portalSpreadsheet_().getUrl()
    };
}

function portalSaveRole_(emailValue, roleValue) {
    const email = portalValidateEmail_(emailValue);
    const role = String(roleValue || '').toLowerCase();
    if (['admin', 'hr', 'user'].indexOf(role) === -1) throw new Error('Choose admin, HR, or user.');
    if (portalBootstrapAdmins_().indexOf(email) !== -1 && role !== 'admin') {
        throw new Error('A bootstrap administrator must keep the admin role.');
    }
    const sheet = portalSheet_('Roles');
    const rows = portalRows_('Roles');
    const index = rows.findIndex(row => String(row[0]).toLowerCase() === email);
    const values = [portalSafeCell_(email), role, new Date()];
    if (index === -1) sheet.appendRow(values);
    else sheet.getRange(index + 2, 1, 1, values.length).setValues([values]);
    return { email: email, role: role };
}

function portalSaveDepartment_(departmentValue, actorEmail) {
    const input = departmentValue || {};
    const name = String(input.name || '').trim();
    if (!name || name.length > 100) throw new Error('Enter a department name up to 100 characters.');
    const emails = [...new Set((Array.isArray(input.users) ? input.users : []).map(email => portalValidateEmail_(email)))];
    if (emails.some(email => portalRoleForEmail_(email) !== 'user')) {
        throw new Error('Departments can only include accounts with the User role.');
    }
    const sheet = portalSheet_('Departments');
    const rows = portalRows_('Departments');
    const keep = rows.filter(row => String(row[0]).toLowerCase() !== name.toLowerCase())
        .map(row => [row[0], row[1], row[2]]);
    const now = new Date();
    const replacement = emails.length
        ? emails.map(email => [portalSafeCell_(name), portalSafeCell_(email), now])
        : [[portalSafeCell_(name), '', now]];
    const output = keep.concat(replacement);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, PORTAL_HEADERS.Departments.length).setValues([PORTAL_HEADERS.Departments]);
    if (output.length) sheet.getRange(2, 1, output.length, PORTAL_HEADERS.Departments.length).setValues(output);
    return { department: { name: name, users: emails }, updatedBy: actorEmail };
}

function portalCreateUserTask_(taskValue, actorEmail) {
    const input = taskValue || {};
    const department = String(input.department || '').trim();
    const title = String(input.title || '').trim();
    const description = String(input.description || '').trim();
    const assignedTo = portalValidateEmail_(input.assignedTo);
    if (!department || !title) throw new Error('Department and task title are required.');
    if (title.length > 200 || description.length > 4000) throw new Error('Task text is too long.');
    const departmentRecord = portalManagerData_().departments.find(item => item.name.toLowerCase() === department.toLowerCase());
    if (departmentRecord && departmentRecord.users.indexOf(assignedTo) === -1) {
        throw new Error('Assign this task to a user in the selected department.');
    }
    if (portalRoleForEmail_(assignedTo) !== 'user') throw new Error('Tasks can only be assigned to a user account.');
    const id = Utilities.getUuid();
    const createdAt = new Date();
    const values = [id, portalSafeCell_(department), portalSafeCell_(title), portalSafeCell_(description),
        portalSafeCell_(assignedTo), portalSafeCell_(actorEmail), createdAt, false, ''];
    portalSheet_('UserTasks').appendRow(values);
    return { task: { id: id, department: department, title: title, description: description,
        assignedTo: assignedTo, createdBy: actorEmail, createdAt: createdAt.toISOString(), userDone: false } };
}

function portalListAllUserTasks_() {
    return portalRows_('UserTasks').map(row => ({
        id: String(row[0]), department: String(row[1]), category: String(row[1]),
        title: String(row[2]), description: String(row[3]), assignedTo: String(row[4]).toLowerCase(),
        createdBy: String(row[5]), createdAt: portalIso_(row[6]), userDone: row[7] === true
    }));
}

function portalListUserTasks_(email) {
    return portalListAllUserTasks_().filter(task => task.assignedTo === email);
}

function portalSetUserTaskDone_(taskIdValue, doneValue, email) {
    const taskId = String(taskIdValue || '');
    const sheet = portalSheet_('UserTasks');
    const rows = portalRows_('UserTasks');
    const index = rows.findIndex(row => String(row[0]) === taskId);
    if (index === -1) throw new Error('Task not found.');
    const row = rows[index];
    if (String(row[4]).toLowerCase() !== email) throw new Error('This task is assigned to another account.');
    const done = doneValue === true;
    const sheetRow = index + 2;
    sheet.getRange(sheetRow, 8, 1, 2).setValues([[done, done ? new Date() : '']]);
    return { taskId: taskId, done: done };
}

function portalValidateEmail_(value) {
    const email = String(value || '').trim().toLowerCase();
    const allowedDomain = (PropertiesService.getScriptProperties().getProperty('ALLOWED_EMAIL_DOMAIN') || 'awsys-i.com').toLowerCase();
    if (!/^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(email) || email.split('@')[1] !== allowedDomain) {
        throw new Error('Use an @' + allowedDomain + ' email address.');
    }
    return email;
}

function portalSafeCell_(value) {
    const text = String(value == null ? '' : value);
    return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function portalIso_(value) {
    return value instanceof Date ? value.toISOString() : String(value || '');
}
