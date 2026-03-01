document.addEventListener('DOMContentLoaded', () => {
    // 1. App State
    let students = JSON.parse(localStorage.getItem('sys_students')) || [];
    let teacherUploads = JSON.parse(localStorage.getItem('sys_teacher_uploads')) || [];
    let results = JSON.parse(localStorage.getItem('sys_results')) || [];
    let currentLang = localStorage.getItem('sys_lang') || 'en';
    let isLoggedIn = localStorage.getItem('sys_logged_in') === 'true';

    // 2. DOM Elements
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const loginForm = document.getElementById('login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const sidebarLinks = document.querySelectorAll('.sidebar-menu a');
    const sections = document.querySelectorAll('.view-section');
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');

    const studentFormContainer = document.getElementById('student-form-container');
    const btnAddStudent = document.getElementById('btn-add-student');
    const btnCancelStudent = document.getElementById('btn-cancel-student');
    const studentForm = document.getElementById('student-form');
    const studentsTableBody = document.querySelector('#students-table tbody');

    // Stats
    const statStudents = document.getElementById('stat-students');

    // Selects
    const idStudentSelect = document.getElementById('id_student_select');
    const certStudentSelect = document.getElementById('cert_student_select');
    const resStudentSelect = document.getElementById('res_student_select');

    // 3. Translation Module
    function applyTranslations() {
        const t = window.translations[currentLang];
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (t[key]) {
                // handle placeholders as well
                if (el.tagName === 'INPUT' && el.placeholder) {
                    el.placeholder = t[key];
                } else {
                    el.innerText = t[key];
                }
            }
        });

        document.documentElement.lang = currentLang;
        document.documentElement.setAttribute('dir', currentLang === 'ur' ? 'rtl' : 'ltr');

        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-lang') === currentLang);
        });
    }

    document.documentElement.addEventListener('click', (e) => {
        if (e.target.classList.contains('lang-btn')) {
            currentLang = e.target.getAttribute('data-lang');
            localStorage.setItem('sys_lang', currentLang);
            applyTranslations();
            renderStudentsTable(); // Re-render table to translate static parts if needed
            populateSelects();
        }
    });

    // Toggle Password Visibility
    const togglePassword = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('password');
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            // Toggle the eye icon
            togglePassword.setAttribute('name', type === 'password' ? 'eye-outline' : 'eye-off-outline');
        });
    }

    // Check remember me on load
    const savedUsername = localStorage.getItem('sys_username');
    if (savedUsername) {
        document.getElementById('username').value = savedUsername;
        document.getElementById('remember-me').checked = true;
    }

    // Forgot credentials logic
    document.getElementById('forgot-username-link').addEventListener('click', (e) => {
        e.preventDefault();
        const t = window.translations[currentLang];
        alert(t['forgot_password_msg'] || 'Please contact the system administrator to recover your username.');
    });

    document.getElementById('forgot-password-link').addEventListener('click', (e) => {
        e.preventDefault();
        const t = window.translations[currentLang];
        alert(t['forgot_password_msg'] || 'Please contact the system administrator to reset your password.');
    });

    // 4. Authentication
    function checkAuth() {
        if (isLoggedIn) {
            loginSection.classList.add('hidden');
            dashboardSection.classList.remove('hidden');
            updateStats();
        } else {
            loginSection.classList.remove('hidden');
            dashboardSection.classList.add('hidden');
        }
    }

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = document.getElementById('username').value;
        const pass = document.getElementById('password').value;
        if (user === 'admin' && pass === 'admin') {
            isLoggedIn = true;
            localStorage.setItem('sys_logged_in', 'true');
            if (document.getElementById('remember-me').checked) {
                localStorage.setItem('sys_username', user);
            } else {
                localStorage.removeItem('sys_username');
            }
            checkAuth();
        } else {
            alert(currentLang === 'en' ? 'Invalid credentials (use admin/admin)' : 'غلط اسناد (استعمال کریں admin/admin)');
        }
    });

    logoutBtn.addEventListener('click', () => {
        isLoggedIn = false;
        localStorage.setItem('sys_logged_in', 'false');
        checkAuth();
    });

    // 5. Navigation & Sidebar
    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            // remove active from all
            sidebarLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            // hide all sections
            sections.forEach(sec => sec.classList.add('hidden'));

            // show target
            const targetId = link.getAttribute('data-target');
            document.getElementById(targetId).classList.remove('hidden');

            // On mobile, hide sidebar after click
            if (window.innerWidth <= 768) {
                sidebar.style.transform = currentLang === 'ur' ? 'translateX(100%)' : 'translateX(-100%)';
            }
        });
    });

    menuToggle.addEventListener('click', () => {
        const isHidden = sidebar.style.transform === 'translateX(-100%)' || sidebar.style.transform === 'translateX(100%)';
        if (isHidden) {
            sidebar.style.transform = 'translateX(0)';
        } else {
            sidebar.style.transform = currentLang === 'ur' ? 'translateX(100%)' : 'translateX(-100%)';
        }
    });

    // 6. Student Management
    btnAddStudent.addEventListener('click', () => {
        studentForm.reset();
        document.getElementById('student_id').value = '';
        studentFormContainer.classList.remove('hidden');
    });

    btnCancelStudent.addEventListener('click', () => {
        studentFormContainer.classList.add('hidden');
    });

    studentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('student_id').value;
        const name = document.getElementById('s_name').value;
        const father = document.getElementById('s_father').value;
        const bform = document.getElementById('s_bform').value;
        const cls = document.getElementById('s_class').value;
        const roll = document.getElementById('s_roll').value;
        const contact = document.getElementById('s_contact').value;

        const studentData = {
            id: id ? parseInt(id) : Date.now(),
            name, father, bform, class: cls, roll, contact
        };

        if (id) {
            // Update
            const index = students.findIndex(s => s.id === parseInt(id));
            if (index !== -1) students[index] = studentData;
        } else {
            // Add
            students.push(studentData);
        }

        saveStudents();
        studentFormContainer.classList.add('hidden');
        renderStudentsTable();
        populateSelects();
        updateStats();
    });

    function saveStudents() {
        localStorage.setItem('sys_students', JSON.stringify(students));
    }

    function renderStudentsTable(filterText = '') {
        studentsTableBody.innerHTML = '';
        const filtered = students.filter(s => s.name.toLowerCase().includes(filterText.toLowerCase()) || s.roll.includes(filterText));

        filtered.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.roll}</td>
                <td>${s.name}</td>
                <td>${s.father}</td>
                <td>Class ${s.class}</td>
                <td>${s.contact}</td>
                <td>
                    <button class="btn-secondary btn-sm" onclick="editStudent(${s.id})" style="padding:4px 8px; font-size:0.8rem;">Edit</button>
                    <button class="btn-danger btn-sm" onclick="deleteStudent(${s.id})" style="padding:4px 8px; font-size:0.8rem;">Delete</button>
                </td>
            `;
            studentsTableBody.appendChild(tr);
        });
    }

    // Global editing functions
    window.editStudent = function (id) {
        const student = students.find(s => s.id === id);
        if (student) {
            document.getElementById('student_id').value = student.id;
            document.getElementById('s_name').value = student.name;
            document.getElementById('s_father').value = student.father;
            document.getElementById('s_bform').value = student.bform;
            document.getElementById('s_class').value = student.class;
            document.getElementById('s_roll').value = student.roll;
            document.getElementById('s_contact').value = student.contact;
            studentFormContainer.classList.remove('hidden');
        }
    }

    window.deleteStudent = function (id) {
        if (confirm(currentLang === 'en' ? 'Are you sure you want to delete?' : 'کیا آپ واقعی حذف کرنا چاہتے ہیں؟')) {
            students = students.filter(s => s.id !== id);
            saveStudents();
            renderStudentsTable();
            populateSelects();
            updateStats();
        }
    }

    document.getElementById('search-student').addEventListener('input', (e) => {
        renderStudentsTable(e.target.value);
    });

    function updateStats() {
        if (statStudents) statStudents.innerText = students.length;
    }

    function populateSelects() {
        if (idStudentSelect) idStudentSelect.innerHTML = '<option value="">Select...</option>';
        if (certStudentSelect) certStudentSelect.innerHTML = '<option value="">Select...</option>';
        if (resStudentSelect) resStudentSelect.innerHTML = '<option value="">Select...</option>';
        students.forEach(s => {
            const opt = `<option value="${s.id}">${s.name} (Roll: ${s.roll})</option>`;
            if (idStudentSelect) idStudentSelect.innerHTML += opt;
            if (certStudentSelect) certStudentSelect.innerHTML += opt;
            if (resStudentSelect) resStudentSelect.innerHTML += opt;
        });
    }

    // 7. ID Card Generation
    const idCardView = document.getElementById('id-card-view');
    document.getElementById('btn-generate-id').addEventListener('click', () => {
        const selectedId = idStudentSelect.value;
        if (!selectedId) return alert('Select a student first.');
        const s = students.find(x => x.id === parseInt(selectedId));

        document.getElementById('id-name').innerText = s.name;
        document.getElementById('id-class-roll').innerText = `Class: ${s.class} | Roll: ${s.roll}`;
        document.getElementById('id-father').innerText = s.father;
        idCardView.classList.remove('hidden');
    });

    document.getElementById('btn-print-id').addEventListener('click', () => {
        window.print();
    });

    document.getElementById('btn-pdf-id').addEventListener('click', () => {
        const element = document.getElementById('printable-id');
        html2pdf().from(element).save('id_card.pdf');
    });


    // 8. Certificate Generation
    const certView = document.getElementById('cert-view');
    document.getElementById('btn-generate-cert').addEventListener('click', () => {
        const selectedId = certStudentSelect.value;
        if (!selectedId) return alert('Select a student first.');
        const s = students.find(x => x.id === parseInt(selectedId));

        document.getElementById('c_name').innerText = s.name;
        document.getElementById('c_father').innerText = s.father;
        document.getElementById('c_date').innerText = document.getElementById('cert_date').value || new Date().toISOString().split('T')[0];
        document.getElementById('c_reason').innerText = document.getElementById('cert_reason').value;
        document.getElementById('c_remark').innerText = document.getElementById('cert_remarks').value;
        certView.classList.remove('hidden');
    });

    document.getElementById('btn-print-cert').addEventListener('click', () => {
        window.print();
    });

    document.getElementById('btn-pdf-cert').addEventListener('click', () => {
        const element = document.getElementById('printable-cert');
        html2pdf().from(element).save('leaving_certificate.pdf');
    });

    // 9. Attendance Module
    // Student Attendance
    document.getElementById('btn-load-att').addEventListener('click', () => {
        const date = document.getElementById('att_date').value;
        const cls = document.getElementById('att_class').value;
        if (!date) return alert('Select date first');

        document.getElementById('print_att_date').innerText = date;
        document.getElementById('print_att_class').innerText = cls;

        const attBody = document.getElementById('att-table-body');
        attBody.innerHTML = '';

        const classStudents = students.filter(s => s.class === cls);
        if (classStudents.length === 0) {
            attBody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No students found</td></tr>';
            return;
        }

        classStudents.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="border: 1px solid var(--border-color);">${s.roll}</td>
                <td style="border: 1px solid var(--border-color);">${s.name}</td>
                <td style="border: 1px solid var(--border-color);">
                    <select class="att-status" data-id="${s.id}">
                        <option value="Present">Present</option>
                        <option value="Absent">Absent</option>
                        <option value="Leave">Leave</option>
                    </select>
                </td>
            `;
            attBody.appendChild(tr);
        });
    });

    document.getElementById('save-att').addEventListener('click', () => {
        // Here we just replace selects with static text for printing
        document.querySelectorAll('.att-status').forEach(sel => {
            const val = sel.value;
            const parent = sel.parentElement;
            parent.innerHTML = val;
        });
        alert(currentLang === 'en' ? 'Attendance saved successfully.' : 'حاضری کامیابی سے محفوظ کی گئی۔');
    });

    document.getElementById('btn-pdf-student-att').addEventListener('click', () => {
        const element = document.getElementById('printable-student-att');
        html2pdf().from(element).save('student_attendance.pdf');
    });

    // Teacher Attendance
    document.getElementById('btn-t-in').addEventListener('click', () => {
        const name = document.getElementById('t_name_check').value;
        if (!name) return alert('Enter teacher name');

        const dateStr = new Date().toISOString().split('T')[0];
        const timeStr = new Date().toLocaleTimeString();
        document.getElementById('print_t_att_date').innerText = dateStr;

        const tbody = document.getElementById('t-att-table-body');
        if (tbody.querySelector('td[colspan]')) tbody.innerHTML = ''; // clear placeholder

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="border: 1px solid var(--border-color);">${name}</td>
            <td style="border: 1px solid var(--border-color);">${timeStr}</td>
            <td style="border: 1px solid var(--border-color);">-</td>
            <td style="border: 1px solid var(--border-color);">${dateStr}</td>
        `;
        tbody.appendChild(tr);
        document.getElementById('t_name_check').value = '';
    });

    document.getElementById('btn-t-out').addEventListener('click', () => {
        const name = document.getElementById('t_name_check').value;
        if (!name) return alert('Enter teacher name');

        const tbody = document.getElementById('t-att-table-body');
        const rows = tbody.querySelectorAll('tr');
        let found = false;
        rows.forEach(r => {
            if (r.cells[0] && r.cells[0].innerText === name) {
                r.cells[2].innerText = new Date().toLocaleTimeString();
                found = true;
            }
        });

        if (!found) alert('Teacher not checked in today.');
        document.getElementById('t_name_check').value = '';
    });

    document.getElementById('btn-pdf-teacher-att').addEventListener('click', () => {
        const element = document.getElementById('printable-teacher-att');
        html2pdf().from(element).save('teacher_attendance.pdf');
    });

    // Teacher Data Upload logic
    const teacherUploadForm = document.getElementById('teacher-upload-form');
    const teacherDataBody = document.getElementById('teacher-data-body');

    function renderTeacherUploads() {
        if (!teacherDataBody) return;
        teacherDataBody.innerHTML = '';
        if (teacherUploads.length === 0) {
            teacherDataBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 20px;">No documents uploaded yet</td></tr>';
            return;
        }

        teacherUploads.forEach(upload => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${upload.teacherName}</strong></td>
                <td>${upload.title}</td>
                <td><span style="background: var(--light-blue); padding: 4px 8px; border-radius: 4px; font-size: 0.85rem;"><ion-icon name="document-text-outline" style="vertical-align: middle;"></ion-icon> ${upload.fileName}</span></td>
                <td>${upload.date}</td>
                <td>
                    <button class="btn-danger btn-sm" onclick="deleteTeacherUpload(${upload.id})">Delete</button>
                    <button class="btn-secondary btn-sm" onclick="alert('File downloaded: ${upload.fileName}')">Download</button>
                </td>
            `;
            teacherDataBody.appendChild(tr);
        });
    }

    if (teacherUploadForm) {
        teacherUploadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const teacherSelect = document.getElementById('teacher_select');
            const docTitle = document.getElementById('t_doc_title').value;
            const docFile = document.getElementById('t_doc_file').files[0];

            if (!teacherSelect.value) return alert('Select a teacher first!');
            if (!docFile) return alert('Please select a file to upload!');

            const newUpload = {
                id: Date.now(),
                teacherName: teacherSelect.value,
                title: docTitle,
                fileName: docFile.name,
                date: new Date().toLocaleDateString()
            };

            teacherUploads.push(newUpload);
            localStorage.setItem('sys_teacher_uploads', JSON.stringify(teacherUploads));
            renderTeacherUploads();

            // clear form
            teacherUploadForm.reset();
            alert(`File successfully uploaded for ${teacherSelect.value}!`);
        });
    }

    window.deleteTeacherUpload = function (id) {
        if (confirm(currentLang === 'en' ? 'Delete this document?' : 'اس دستاویز کو حذف کریں؟')) {
            teacherUploads = teacherUploads.filter(u => u.id !== id);
            localStorage.setItem('sys_teacher_uploads', JSON.stringify(teacherUploads));
            renderTeacherUploads();
        }
    }

    // Result Management Logic
    const resultForm = document.getElementById('result-form');
    const resultTableBody = document.getElementById('result-table-body');

    function renderResultsTable() {
        if (!resultTableBody) return;
        resultTableBody.innerHTML = '';
        if (results.length === 0) {
            resultTableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 20px;">No results found</td></tr>';
            return;
        }

        results.forEach(res => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${res.studentRoll}</td>
                <td><strong>${res.studentName}</strong></td>
                <td>${res.examType}</td>
                <td>${res.total}</td>
                <td>${res.obtained}</td>
                <td><span style="color: ${res.percentage >= 40 ? 'var(--success)' : 'var(--danger)'}; font-weight: bold;">${res.percentage}%</span></td>
                <td><strong>${res.grade}</strong></td>
                <td>
                    <button class="btn-primary btn-sm" onclick="viewResult(${res.id})" style="padding:4px 8px; font-size:0.8rem;">View</button>
                    <button class="btn-danger btn-sm" onclick="deleteResult(${res.id})" style="padding:4px 8px; font-size:0.8rem;">Delete</button>
                </td>
            `;
            resultTableBody.appendChild(tr);
        });
    }

    if (resultForm) {
        resultForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const sId = document.getElementById('res_student_select').value;
            if (!sId) return alert('Please select a student');

            const student = students.find(s => s.id === parseInt(sId));
            const examType = document.getElementById('res_exam_type').value;

            const math = parseFloat(document.getElementById('res_math').value) || 0;
            const eng = parseFloat(document.getElementById('res_eng').value) || 0;
            const sci = parseFloat(document.getElementById('res_sci').value) || 0;
            const urdu = parseFloat(document.getElementById('res_urdu').value) || 0;

            const obtained = math + eng + sci + urdu;
            const total = 400;
            const percentage = ((obtained / total) * 100).toFixed(2);

            let grade = 'F';
            if (percentage >= 80) grade = 'A+';
            else if (percentage >= 70) grade = 'A';
            else if (percentage >= 60) grade = 'B';
            else if (percentage >= 50) grade = 'C';
            else if (percentage >= 40) grade = 'D';

            const newResult = {
                id: Date.now(),
                studentId: student.id,
                studentName: student.name,
                studentFather: student.father,
                studentRoll: student.roll,
                studentClass: student.class,
                examType,
                marks: { math, eng, sci, urdu },
                obtained,
                total,
                percentage,
                grade
            };

            results.push(newResult);
            localStorage.setItem('sys_results', JSON.stringify(results));
            renderResultsTable();
            resultForm.reset();
            alert('Result saved successfully!');
        });
    }

    window.deleteResult = function (id) {
        if (confirm(currentLang === 'en' ? 'Delete this result?' : 'کیا آپ واقعی اس نتیجے کو حذف کرنا چاہتے ہیں؟')) {
            results = results.filter(r => r.id !== id);
            localStorage.setItem('sys_results', JSON.stringify(results));
            renderResultsTable();
        }
    }

    let currentlyViewedResult = null;

    window.viewResult = function (id) {
        const res = results.find(r => r.id === id);
        if (!res) return;
        currentlyViewedResult = res;

        document.getElementById('pr_name').innerText = res.studentName;
        document.getElementById('pr_father').innerText = res.studentFather;
        document.getElementById('pr_roll').innerText = res.studentRoll;
        document.getElementById('pr_class').innerText = res.studentClass;
        document.getElementById('pr_exam').innerText = res.examType;

        document.getElementById('pr_math').innerText = res.marks.math;
        document.getElementById('pr_eng').innerText = res.marks.eng;
        document.getElementById('pr_sci').innerText = res.marks.sci;
        document.getElementById('pr_urdu').innerText = res.marks.urdu;

        document.getElementById('pr_obtained').innerText = res.obtained;
        document.getElementById('pr_percent').innerText = res.percentage;
        document.getElementById('pr_grade').innerText = res.grade;
        document.getElementById('pr_status').innerText = res.percentage >= 40 ? 'PASS' : 'FAIL';

        document.getElementById('result-view').classList.remove('hidden');
        document.getElementById('result-view').scrollIntoView({ behavior: 'smooth' });
    }

    document.getElementById('btn-print-result').addEventListener('click', () => {
        if (!currentlyViewedResult) return alert('Please view a result from the table first to print it.');
        window.print();
    });

    document.getElementById('btn-pdf-result').addEventListener('click', () => {
        if (!currentlyViewedResult) return alert('Please view a result from the table first to download PDF.');
        const element = document.getElementById('printable-result');
        html2pdf().from(element).save(`report_card_${currentlyViewedResult.studentRoll}.pdf`);
    });

    // 10. Backup System
    document.getElementById('btn-export').addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(students));
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", "school_system_backup.json");
        dlAnchorElem.click();
    });

    // Init Calls
    applyTranslations();
    checkAuth();
    renderStudentsTable();
    populateSelects();
    renderTeacherUploads();
    renderResultsTable();

});
