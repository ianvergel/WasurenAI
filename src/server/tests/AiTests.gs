function testAi() {
    const details = {
        full_name: 'Juan Dela Cruz', position: 'Junior Developer',
        department: 'Development', start_date: '2027-02-01'
    };
    console.log(JSON.stringify(buildPlan_({ details: details }), null, 2));
    console.log(JSON.stringify(draftEmails_({ details: details }), null, 2));
}