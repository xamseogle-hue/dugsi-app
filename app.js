/**
 * Dugsiga Manager - Main Application Logic
 * Handles Routing, Views rendering, DOM Events, Chart.js integrations, and Modals.
 */

const App = {
  // Chart.js instances
  charts: {
    revenue: null,
    attendance: null
  },

  // Active view state
  currentView: 'dashboard',

  // Initialize Application
  init() {
    console.log("Initializing Dugsiga Manager App...");
    
    // Initialize Data Store
    Store.init();

    // Setup Login Event Handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // Setup Logout Event Handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }

    // Setup Student Form Submission Handler
    const studentForm = document.getElementById('student-form');
    if (studentForm) {
      studentForm.addEventListener('submit', (e) => this.handleStudentSubmit(e));
    }

    // Setup Attendance Form Submission Handler
    const attendanceForm = document.getElementById('attendance-batch-form');
    if (attendanceForm) {
      attendanceForm.addEventListener('submit', (e) => this.handleAttendanceSubmit(e));
    }

    // Setup Fee Form Submission Handler
    const feeForm = document.getElementById('fee-form');
    if (feeForm) {
      feeForm.addEventListener('submit', (e) => this.handleFeeSubmit(e));
      
      // Toggle Amount Paid field based on fee status select
      const statusSelect = document.getElementById('fee-status-select');
      const paidGroup = document.getElementById('fee-paid-group');
      const amountDueInput = document.getElementById('fee-amount-input');
      const amountPaidInput = document.getElementById('fee-paid-input');
      
      statusSelect.addEventListener('change', () => {
        if (statusSelect.value === 'Paid') {
          paidGroup.style.display = 'block';
          amountPaidInput.value = amountDueInput.value;
        } else {
          paidGroup.style.display = 'none';
          amountPaidInput.value = 0;
        }
      });

      amountDueInput.addEventListener('input', () => {
        if (statusSelect.value === 'Paid') {
          amountPaidInput.value = amountDueInput.value;
        }
      });
    }

    // Setup Student Profile Edit Handler
    const profileEditBtn = document.getElementById('profile-edit-btn');
    if (profileEditBtn) {
      profileEditBtn.addEventListener('click', () => {
        const studentId = profileEditBtn.getAttribute('data-student-id');
        this.closeModal('profile-modal');
        this.openStudentEditModal(studentId);
      });
    }

    // Check existing session
    this.checkSession();
  },

  // Check user session
  checkSession() {
    const session = sessionStorage.getItem('dugsi_session');
    if (session === 'logged_in') {
      document.getElementById('login-container').style.display = 'none';
      document.getElementById('app-layout').style.display = 'flex';
      
      // Load current view
      this.navigateTo(this.currentView);
    } else {
      document.getElementById('login-container').style.display = 'flex';
      document.getElementById('app-layout').style.display = 'none';
      feather.replace();
    }
  },

  // Handle Admin Authentication
  handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value.trim();
    const errDiv = document.getElementById('login-error');

    if (user === 'admin' && pass === '123') {
      errDiv.style.display = 'none';
      sessionStorage.setItem('dugsi_session', 'logged_in');
      
      document.getElementById('login-container').style.display = 'none';
      document.getElementById('app-layout').style.display = 'flex';
      
      this.navigateTo('dashboard');
    } else {
      errDiv.style.display = 'block';
    }
  },

  // Handle Logout
  handleLogout() {
    sessionStorage.removeItem('dugsi_session');
    document.getElementById('login-username').value = 'admin';
    document.getElementById('login-password').value = '123';
    this.currentView = 'dashboard';
    this.checkSession();
  },

  // View Routing Logic
  navigateTo(viewName) {
    this.currentView = viewName;
    
    // Update sidebar active classes
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    const viewTitle = document.getElementById('view-title');
    const viewSubtitle = document.getElementById('view-subtitle');
    const content = document.getElementById('content-area');

    // Clean up previous charts
    this.destroyCharts();

    // Render appropriate view
    switch (viewName) {
      case 'dashboard':
        viewTitle.innerText = "Dashboard";
        viewSubtitle.innerText = "Real-time school metrics & summaries";
        this.renderDashboard(content);
        break;
      case 'students':
        viewTitle.innerText = "Students Management";
        viewSubtitle.innerText = "Register, edit, and track student profiles";
        this.renderStudents(content);
        break;
      case 'attendance':
        viewTitle.innerText = "Attendance Matrix";
        viewSubtitle.innerText = "Monitor daily logs and register attendance";
        this.renderAttendance(content);
        break;
      case 'fees':
        viewTitle.innerText = "Fees & Finances";
        viewSubtitle.innerText = "Track invoices, generate bills, and log tuition payments";
        this.renderFees(content);
        break;
      case 'reports':
        viewTitle.innerText = "School Reports";
        viewSubtitle.innerText = "Academic attendance warnings and financial audits";
        this.renderReports(content);
        break;
      default:
        content.innerHTML = `<div class="glass-card text-center"><p>View not found.</p></div>`;
    }

    // Refresh feather icons
    feather.replace();
  },

  // Destroy Chart.js instances to prevent canvas issues
  destroyCharts() {
    if (this.charts.revenue) {
      this.charts.revenue.destroy();
      this.charts.revenue = null;
    }
    if (this.charts.attendance) {
      this.charts.attendance.destroy();
      this.charts.attendance = null;
    }
  },

  // MODAL UTILITIES
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('show');
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('show');
    }
  },

  /* ==========================================================
   * 1. DASHBOARD VIEW RENDER
   * ========================================================== */
  renderDashboard(container) {
    const students = Store.getStudents();
    const fees = Store.getFees();
    const attendance = Store.getAttendance();

    const activeStudents = students.filter(s => s.isActive);
    const totalStudents = students.length;

    // Calculate total revenue from paid fees
    const totalRevenue = fees
      .filter(f => f.status === 'Paid')
      .reduce((sum, f) => sum + parseFloat(f.amountPaid), 0);

    // Calculate outstanding fees
    const outstandingFees = fees
      .filter(f => f.status === 'Unpaid')
      .reduce((sum, f) => sum + (parseFloat(f.amountDue) - parseFloat(f.amountPaid)), 0);

    // Get today's attendance or latest recorded day attendance
    const dates = Store.getLastActiveDates(1);
    const targetDate = dates.length > 0 ? dates[0] : new Date().toISOString().split('T')[0];
    
    const targetAttendance = attendance.filter(a => a.date === targetDate);
    const totalToday = targetAttendance.length;
    const presentToday = targetAttendance.filter(a => a.status === 'Present').length;
    const lateToday = targetAttendance.filter(a => a.status === 'Late').length;
    const absentToday = targetAttendance.filter(a => a.status === 'Absent').length;

    const attendedCount = presentToday + lateToday;
    const attendanceRate = totalToday > 0 ? Math.round((attendedCount / totalToday) * 100) : 0;
    
    // Formatting currency
    const formatCurrency = (val) => `$${parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;

    container.innerHTML = `
      <!-- Metric Cards Grid -->
      <div class="grid grid-cols-4 gap-24" style="margin-bottom: 32px;">
        <div class="glass-card metric-card">
          <div class="metric-icon primary">
            <i data-feather="users"></i>
          </div>
          <div class="metric-details">
            <span class="metric-title">Total Students</span>
            <span class="metric-value">${totalStudents}</span>
            <span class="text-muted" style="font-size: 0.75rem;">${activeStudents.length} Active • ${totalStudents - activeStudents.length} Inactive</span>
          </div>
        </div>

        <div class="glass-card metric-card">
          <div class="metric-icon success">
            <i data-feather="dollar-sign"></i>
          </div>
          <div class="metric-details">
            <span class="metric-title">Total Revenue</span>
            <span class="metric-value">${formatCurrency(totalRevenue)}</span>
            <span class="text-muted" style="font-size: 0.75rem;">Tuition Paid In-Full</span>
          </div>
        </div>

        <div class="glass-card metric-card">
          <div class="metric-icon info">
            <i data-feather="calendar"></i>
          </div>
          <div class="metric-details">
            <span class="metric-title">Attendance Rate</span>
            <span class="metric-value">${attendanceRate}%</span>
            <span class="text-muted" style="font-size: 0.75rem;">Recorded: ${targetDate}</span>
          </div>
        </div>

        <div class="glass-card metric-card">
          <div class="metric-icon danger">
            <i data-feather="alert-circle"></i>
          </div>
          <div class="metric-details">
            <span class="metric-title">Outstanding Fees</span>
            <span class="metric-value">${formatCurrency(outstandingFees)}</span>
            <span class="text-muted" style="font-size: 0.75rem;">Pending Payments</span>
          </div>
        </div>
      </div>

      <!-- Charts & Aggregations Grid -->
      <div class="grid grid-cols-2-1 gap-24">
        <!-- Revenue Over Time Line Chart -->
        <div class="glass-card">
          <h3 style="font-size: 1.1rem; margin-bottom: 20px;">Monthly Revenue Trends</h3>
          <div class="chart-container">
            <canvas id="revenue-chart"></canvas>
          </div>
        </div>

        <!-- Attendance Doughnut Chart -->
        <div class="glass-card">
          <h3 style="font-size: 1.1rem; margin-bottom: 20px;">Attendance Breakdown</h3>
          <p class="text-muted" style="font-size: 0.8rem; margin-top: -15px; margin-bottom: 15px;">Log for ${targetDate}</p>
          <div class="chart-container">
            <canvas id="attendance-chart"></canvas>
          </div>
        </div>
      </div>

      <!-- Quick Summary List -->
      <div class="glass-card" style="margin-top: 24px;">
        <div class="flex justify-between align-center" style="margin-bottom: 16px;">
          <h3 style="font-size: 1.1rem;">Quick Actions & Info</h3>
          <button class="btn btn-secondary btn-sm" onclick="App.navigateTo('students')">Manage Students</button>
        </div>
        <div class="grid grid-cols-3 gap-16">
          <div class="glass-card" style="padding: 16px; background: rgba(255, 255, 255, 0.4); display: flex; align-items: center; gap: 12px; cursor: pointer;" onclick="App.openTakeAttendanceModal()">
            <i data-feather="check-square" style="color: var(--success);"></i>
            <div>
              <strong style="font-size: 0.85rem; display: block;">Daily Attendance</strong>
              <span class="text-muted" style="font-size: 0.75rem;">Record logs for today</span>
            </div>
          </div>
          <div class="glass-card" style="padding: 16px; background: rgba(255, 255, 255, 0.4); display: flex; align-items: center; gap: 12px; cursor: pointer;" onclick="App.openInvoiceModal()">
            <i data-feather="file-text" style="color: var(--info);"></i>
            <div>
              <strong style="font-size: 0.85rem; display: block;">Issue Invoice</strong>
              <span class="text-muted" style="font-size: 0.75rem;">Create new fee invoice</span>
            </div>
          </div>
          <div class="glass-card" style="padding: 16px; background: rgba(255, 255, 255, 0.4); display: flex; align-items: center; gap: 12px; cursor: pointer;" onclick="App.triggerGenerateMonthlyFees()">
            <i data-feather="refresh-cw" style="color: var(--warning);"></i>
            <div>
              <strong style="font-size: 0.85rem; display: block;">Generate Monthly Fees</strong>
              <span class="text-muted" style="font-size: 0.75rem;">Bill all active students</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Render Charts
    this.initRevenueChart(fees);
    this.initAttendanceChart(totalToday, presentToday, lateToday, absentToday);
  },

  // Chart 1: Revenue Line Chart
  initRevenueChart(fees) {
    const ctx = document.getElementById('revenue-chart').getContext('2d');
    
    // Group paid fees by Month
    const monthlyData = {};
    fees.forEach(f => {
      if (f.status === 'Paid') {
        const month = f.month;
        monthlyData[month] = (monthlyData[month] || 0) + parseFloat(f.amountPaid);
      }
    });

    // Order months chronologically (May, June, July)
    const monthsOrder = ['May 2026', 'June 2026', 'July 2026'];
    // Filter months that actually have data or are standard
    const labels = monthsOrder;
    const data = monthsOrder.map(m => monthlyData[m] || 0);

    this.charts.revenue = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Collected Revenue ($)',
          data: data,
          borderColor: '#0f172a',
          backgroundColor: 'rgba(15, 23, 42, 0.05)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#10b981',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            grid: { color: 'rgba(15, 23, 42, 0.05)' },
            ticks: {
              callback: value => '$' + value,
              color: '#64748b'
            }
          },
          x: {
            grid: { display: false },
            ticks: { color: '#64748b' }
          }
        }
      }
    });
  },

  // Chart 2: Attendance Doughnut
  initAttendanceChart(total, present, late, absent) {
    const ctx = document.getElementById('attendance-chart').getContext('2d');
    
    if (total === 0) {
      // Draw empty chart placeholder
      this.charts.attendance = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['No Records Today'],
          datasets: [{
            data: [100],
            backgroundColor: ['#e2e8f0']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
      return;
    }

    this.charts.attendance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Present', 'Late', 'Absent'],
        datasets: [{
          data: [present, late, absent],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
          borderColor: '#ffffff',
          borderWidth: 2,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { 
            position: 'bottom',
            labels: {
              font: { family: 'Inter', size: 11 },
              boxWidth: 12
            }
          }
        },
        cutout: '65%'
      }
    });
  },

  /* ==========================================================
   * 2. STUDENT MANAGEMENT MODULE
   * ========================================================== */
  renderStudents(container) {
    container.innerHTML = `
      <div class="glass-card" style="margin-bottom: 24px;">
        <div class="flex justify-between align-center" style="gap: 16px; flex-wrap: wrap;">
          <!-- Real time search -->
          <div style="position: relative; flex: 1; min-width: 250px; max-width: 400px;">
            <i data-feather="search" style="position: absolute; left: 16px; top: 12px; width: 18px; height: 18px; color: var(--text-light);"></i>
            <input type="text" id="student-search" class="form-input" placeholder="Search by name, ID, parent, or grade..." style="padding-left: 48px;">
          </div>
          
          <button class="btn btn-primary" onclick="App.openStudentAddModal()">
            <i data-feather="plus"></i> Add Student
          </button>
        </div>
      </div>

      <div class="glass-card">
        <div class="table-responsive">
          <table class="table" id="students-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Full Name</th>
                <th>Grade</th>
                <th>Parent Name</th>
                <th>Phone</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="students-table-body">
              <!-- Dynamically rendered rows -->
            </tbody>
          </table>
        </div>
        <div id="students-empty" class="text-center text-muted" style="display: none; padding: 40px;">
          <i data-feather="users" style="width: 48px; height: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
          <p>No students found matching your query.</p>
        </div>
      </div>
    `;

    // Bind real-time search
    const searchInput = document.getElementById('student-search');
    searchInput.addEventListener('input', () => this.filterStudentsTable(searchInput.value));

    // Initial table render
    this.filterStudentsTable('');
  },

  filterStudentsTable(query) {
    const students = Store.searchStudents(query);
    const tbody = document.getElementById('students-table-body');
    const emptyDiv = document.getElementById('students-empty');

    if (students.length === 0) {
      tbody.innerHTML = '';
      emptyDiv.style.display = 'block';
      return;
    }

    emptyDiv.style.display = 'none';
    tbody.innerHTML = students.map(student => `
      <tr class="clickable" onclick="App.viewStudentProfile('${student.id}')">
        <td class="font-bold">${student.id}</td>
        <td style="font-weight: 500;">${student.fullName}</td>
        <td>${student.grade}</td>
        <td>${student.parentName}</td>
        <td>${student.phone}</td>
        <td>
          <span class="badge ${student.isActive ? 'badge-success' : 'badge-danger'}">
            ${student.isActive ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td class="text-right" onclick="event.stopPropagation()">
          <div class="flex" style="gap: 8px; justify-content: flex-end;">
            <button class="btn btn-secondary btn-sm" style="padding: 6px 12px;" onclick="App.viewStudentProfile('${student.id}')">Profile</button>
            <button class="btn btn-primary btn-sm" style="padding: 6px 12px;" onclick="App.openStudentEditModal('${student.id}')">Edit</button>
          </div>
        </td>
      </tr>
    `).join('');

    feather.replace();
  },

  // Add student trigger
  openStudentAddModal() {
    document.getElementById('student-modal-title').innerText = "Add Student";
    document.getElementById('student-id-field').value = "";
    document.getElementById('student-name').value = "";
    document.getElementById('student-grade').value = "";
    document.getElementById('student-parent').value = "";
    document.getElementById('student-phone').value = "";
    document.getElementById('student-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('student-status').value = "true";
    document.getElementById('student-status').disabled = true; // Inactive status is toggleable only on editing

    this.openModal('student-modal');
  },

  // Edit student trigger
  openStudentEditModal(studentId) {
    const students = Store.getStudents();
    const student = students.find(s => s.id === studentId);
    
    if (student) {
      document.getElementById('student-modal-title').innerText = "Edit Student Details";
      document.getElementById('student-id-field').value = student.id;
      document.getElementById('student-name').value = student.fullName;
      document.getElementById('student-grade').value = student.grade;
      document.getElementById('student-parent').value = student.parentName;
      document.getElementById('student-phone').value = student.phone;
      document.getElementById('student-date').value = student.enrollmentDate;
      document.getElementById('student-status').value = student.isActive ? "true" : "false";
      document.getElementById('student-status').disabled = false;

      this.openModal('student-modal');
    }
  },

  // Handle student submit
  handleStudentSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('student-id-field').value;
    const name = document.getElementById('student-name').value.trim();
    const grade = document.getElementById('student-grade').value;
    const parent = document.getElementById('student-parent').value.trim();
    const phone = document.getElementById('student-phone').value.trim();
    const date = document.getElementById('student-date').value;
    const isActive = document.getElementById('student-status').value === 'true';

    const studentData = {
      fullName: name,
      grade: grade,
      parentName: parent,
      phone: phone,
      enrollmentDate: date,
      isActive: isActive
    };

    if (id) {
      // Edit mode
      Store.updateStudent(id, studentData);
    } else {
      // Add mode
      Store.addStudent(studentData);
    }

    this.closeModal('student-modal');
    
    // Refresh student page or navigate if called from elsewhere
    if (this.currentView === 'students') {
      this.navigateTo('students');
    } else if (this.currentView === 'dashboard') {
      this.navigateTo('dashboard');
    }
  },

  // Student profile detailed view
  viewStudentProfile(studentId) {
    const student = Store.getStudents().find(s => s.id === studentId);
    if (!student) return;

    // Load elements
    document.getElementById('profile-student-name').innerText = student.fullName;
    document.getElementById('profile-student-id').innerText = `Student ID: ${student.id}`;
    document.getElementById('profile-grade').innerText = student.grade;
    document.getElementById('profile-parent').innerText = student.parentName;
    document.getElementById('profile-phone').innerText = student.phone;
    document.getElementById('profile-enrollment').innerText = student.enrollmentDate;

    // Status Badge
    const statusBadge = document.getElementById('profile-status');
    statusBadge.className = `badge ${student.isActive ? 'badge-success' : 'badge-danger'}`;
    statusBadge.innerText = student.isActive ? 'Active' : 'Inactive';

    // Attendance Summary
    const summary = Store.getStudentAttendanceSummary(studentId);
    document.getElementById('profile-attendance-rate').innerText = `${summary.rate}%`;

    // Render Calendar blocks
    const calendarGrid = document.getElementById('attendance-calendar-grid');
    calendarGrid.innerHTML = summary.history30Days.map(day => {
      let label = `${day.date}: ${day.status}`;
      if (day.status === 'Weekend') label = `${day.date}: Weekend (No Classes)`;
      if (day.status === 'None') label = `${day.date}: No records available`;

      return `
        <div class="calendar-box ${day.status}">
          ${day.dayNum}
          <div class="tooltip">${label}</div>
        </div>
      `;
    }).join('');

    // Bind Edit Button inside profile
    const editBtn = document.getElementById('profile-edit-btn');
    editBtn.setAttribute('data-student-id', studentId);

    this.openModal('profile-modal');
  },

  /* ==========================================================
   * 3. ATTENDANCE MATRIX & LOGS
   * ========================================================== */
  renderAttendance(container) {
    const activeDates = Store.getLastActiveDates(7);
    const activeStudents = Store.getStudents().filter(s => s.isActive);
    const attendance = Store.getAttendance();

    // Render headers for matrix
    let dateHeadersHtml = activeDates.map(date => {
      // Format Date: e.g. Jun 28
      const d = new Date(date);
      const mStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `<th class="text-center" style="font-size: 0.75rem;">${mStr}</th>`;
    }).join('');

    // Build rows
    let rowsHtml = '';
    
    if (activeStudents.length === 0) {
      rowsHtml = `<tr><td colspan="${activeDates.length + 3}" class="text-center text-muted">No active students registered.</td></tr>`;
    } else {
      rowsHtml = activeStudents.map(student => {
        let dateCellsHtml = activeDates.map(date => {
          const match = attendance.find(a => a.studentId === student.id && a.date === date);
          const status = match ? match.status : 'None';
          
          let tooltip = `${student.fullName}<br>${date}: ${status}`;
          if (status === 'None') tooltip = `${student.fullName}<br>${date}: No Record`;

          // Cycle attendance onClick is super engaging!
          return `
            <td class="text-center">
              <span class="status-dot ${status}" 
                    style="position: relative;" 
                    onclick="App.cycleAttendanceStatus('${student.id}', '${date}', '${status}')" 
                    title="${date}: ${status} (Click to toggle)">
              </span>
            </td>
          `;
        }).join('');

        return `
          <tr>
            <td class="font-bold">${student.id}</td>
            <td style="font-weight: 500;">${student.fullName}</td>
            <td><span class="badge badge-info" style="font-size: 0.7rem;">${student.grade}</span></td>
            ${dateCellsHtml}
          </tr>
        `;
      }).join('');
    }

    container.innerHTML = `
      <div class="glass-card" style="margin-bottom: 24px;">
        <div class="flex justify-between align-center" style="flex-wrap: wrap; gap: 16px;">
          <div>
            <h3 style="font-size: 1.1rem; margin-bottom: 4px;">Weekly Log Grid</h3>
            <p class="text-muted" style="font-size: 0.8rem;">Visualizing status details. Click on any status dot inside table to cycle through statuses directly!</p>
          </div>
          <button class="btn btn-primary" onclick="App.openTakeAttendanceModal()">
            <i data-feather="check-square"></i> Take Attendance Today
          </button>
        </div>
      </div>

      <div class="glass-card">
        <div class="table-responsive">
          <table class="table attendance-matrix-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Grade</th>
                ${dateHeadersHtml}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;

    feather.replace();
  },

  // Matrix inline status toggler (Present -> Late -> Absent -> None -> Present)
  cycleAttendanceStatus(studentId, date, currentStatus) {
    const statuses = ['Present', 'Late', 'Absent', 'None'];
    let nextIdx = (statuses.indexOf(currentStatus) + 1) % statuses.length;
    let nextStatus = statuses[nextIdx];

    if (nextStatus === 'None') {
      // Remove or keep as None? Let's just update the status to None or delete record
      Store.recordAttendance(studentId, 'None', date);
    } else {
      Store.recordAttendance(studentId, nextStatus, date);
    }
    
    // Rerender attendance view
    this.renderAttendance(document.getElementById('content-area'));
  },

  // Open take attendance modal
  openTakeAttendanceModal() {
    const activeStudents = Store.getStudents().filter(s => s.isActive);
    const today = new Date().toISOString().split('T')[0];
    
    document.getElementById('attendance-date-input').value = today;
    
    // Load student batch items
    const listContainer = document.getElementById('attendance-batch-list');
    
    if (activeStudents.length === 0) {
      listContainer.innerHTML = `<p class="text-muted text-center">No active students available to take attendance.</p>`;
    } else {
      // Check if attendance already recorded today to set default selections
      const currentAttendance = Store.getAttendance();
      
      listContainer.innerHTML = activeStudents.map(student => {
        const match = currentAttendance.find(a => a.studentId === student.id && a.date === today);
        const selectedStatus = match ? match.status : 'Present'; // Default to present

        return `
          <div class="attendance-batch-row">
            <div>
              <strong style="font-size: 0.95rem; display: block;">${student.fullName}</strong>
              <span class="text-muted" style="font-size: 0.75rem;">${student.id} • ${student.grade}</span>
            </div>
            
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" name="att-${student.id}" value="Present" ${selectedStatus === 'Present' ? 'checked' : ''}>
                <span class="badge badge-success" style="padding: 2px 8px;">Present</span>
              </label>
              <label class="radio-label">
                <input type="radio" name="att-${student.id}" value="Late" ${selectedStatus === 'Late' ? 'checked' : ''}>
                <span class="badge badge-warning" style="padding: 2px 8px;">Late</span>
              </label>
              <label class="radio-label">
                <input type="radio" name="att-${student.id}" value="Absent" ${selectedStatus === 'Absent' ? 'checked' : ''}>
                <span class="badge badge-danger" style="padding: 2px 8px;">Absent</span>
              </label>
            </div>
          </div>
        `;
      }).join('');
    }

    // Dynamic date change listener to load specific statuses
    const dateInput = document.getElementById('attendance-date-input');
    dateInput.onchange = () => {
      const selectedDate = dateInput.value;
      const currentAttendance = Store.getAttendance();
      
      activeStudents.forEach(student => {
        const match = currentAttendance.find(a => a.studentId === student.id && a.date === selectedDate);
        const selectedStatus = match ? match.status : 'Present';
        
        const radio = document.querySelector(`input[name="att-${student.id}"][value="${selectedStatus}"]`);
        if (radio) radio.checked = true;
      });
    };

    this.openModal('take-attendance-modal');
  },

  // Save batch attendance logs
  handleAttendanceSubmit(e) {
    e.preventDefault();
    const date = document.getElementById('attendance-date-input').value;
    const activeStudents = Store.getStudents().filter(s => s.isActive);
    
    activeStudents.forEach(student => {
      const radio = document.querySelector(`input[name="att-${student.id}"]:checked`);
      if (radio) {
        Store.recordAttendance(student.id, radio.value, date);
      }
    });

    this.closeModal('take-attendance-modal');
    
    // Refresh page
    if (this.currentView === 'attendance') {
      this.navigateTo('attendance');
    } else {
      this.navigateTo('dashboard');
    }
  },

  /* ==========================================================
   * 4. FINANCE AND FEES MODULE
   * ========================================================== */
  renderFees(container) {
    const fees = Store.getFees();
    const students = Store.getStudents();
    
    container.innerHTML = `
      <div class="glass-card" style="margin-bottom: 24px;">
        <div class="flex justify-between align-center" style="flex-wrap: wrap; gap: 16px;">
          <div style="position: relative; flex: 1; min-width: 250px; max-width: 350px;">
            <i data-feather="search" style="position: absolute; left: 16px; top: 12px; width: 18px; height: 18px; color: var(--text-light);"></i>
            <input type="text" id="fees-search" class="form-input" placeholder="Search by student name or invoice..." style="padding-left: 48px;">
          </div>
          
          <div class="flex gap-16" style="flex-wrap: wrap;">
            <button class="btn btn-secondary" onclick="App.triggerGenerateMonthlyFees()">
              <i data-feather="refresh-cw"></i> Bill All Students
            </button>
            <button class="btn btn-primary" onclick="App.openInvoiceModal()">
              <i data-feather="plus"></i> Create Invoice
            </button>
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="table-responsive">
          <table class="table" id="fees-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Student</th>
                <th>Grade</th>
                <th>Billing Month</th>
                <th>Amount Due</th>
                <th>Amount Paid</th>
                <th>Status</th>
                <th>Payment Date</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody id="fees-table-body">
              <!-- Filled dynamically -->
            </tbody>
          </table>
        </div>
        <div id="fees-empty" class="text-center text-muted" style="display: none; padding: 40px;">
          <i data-feather="dollar-sign" style="width: 48px; height: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
          <p>No billing or invoices found.</p>
        </div>
      </div>
    `;

    // Filter Bind
    const searchInput = document.getElementById('fees-search');
    searchInput.addEventListener('input', () => this.filterFeesTable(searchInput.value));

    // Render Table items
    this.filterFeesTable('');
  },

  filterFeesTable(query) {
    const fees = Store.getFees();
    const students = Store.getStudents();
    const tbody = document.getElementById('fees-table-body');
    const emptyDiv = document.getElementById('fees-empty');

    const lowerQuery = query.toLowerCase();

    // Map fee to student details
    const mappedFees = fees.map(fee => {
      const student = students.find(s => s.id === fee.studentId);
      return {
        ...fee,
        studentName: student ? student.fullName : 'Unknown Student',
        studentGrade: student ? student.grade : 'N/A'
      };
    });

    const filtered = mappedFees.filter(f => 
      f.id.toLowerCase().includes(lowerQuery) ||
      f.studentName.toLowerCase().includes(lowerQuery) ||
      f.studentGrade.toLowerCase().includes(lowerQuery) ||
      f.month.toLowerCase().includes(lowerQuery) ||
      f.status.toLowerCase().includes(lowerQuery)
    );

    // Sort descending by Invoice ID (newest first)
    filtered.sort((a, b) => b.id.localeCompare(a.id));

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyDiv.style.display = 'block';
      return;
    }

    emptyDiv.style.display = 'none';
    tbody.innerHTML = filtered.map(fee => {
      const isPaid = fee.status === 'Paid';
      const actionBtn = isPaid 
        ? `<button class="btn btn-secondary btn-sm" style="padding: 6px 12px;" onclick="App.toggleFee('${fee.id}', false)">Mark Unpaid</button>`
        : `<button class="btn btn-primary btn-sm" style="padding: 6px 12px;" onclick="App.toggleFee('${fee.id}', true)">Mark Paid</button>`;

      return `
        <tr>
          <td class="font-bold">${fee.id}</td>
          <td style="font-weight: 500;">${fee.studentName}</td>
          <td><span class="badge badge-info" style="font-size: 0.7rem;">${fee.studentGrade}</span></td>
          <td>${fee.month}</td>
          <td>$${fee.amountDue}</td>
          <td>$${fee.amountPaid}</td>
          <td>
            <span class="badge ${isPaid ? 'badge-success' : 'badge-danger'}">
              ${fee.status}
            </span>
          </td>
          <td>${fee.paymentDate || '—'}</td>
          <td class="text-right">
            ${actionBtn}
          </td>
        </tr>
      `;
    }).join('');

    feather.replace();
  },

  // Toggle Fee paid status
  toggleFee(feeId, setPaid) {
    Store.toggleFeeStatus(feeId, setPaid);
    
    // Refresh
    if (this.currentView === 'fees') {
      this.filterFeesTable(document.getElementById('fees-search').value);
    } else if (this.currentView === 'dashboard') {
      this.navigateTo('dashboard');
    }
  },

  // Open single invoice issuing modal
  openInvoiceModal() {
    const students = Store.getStudents().filter(s => s.isActive);
    
    const select = document.getElementById('fee-student-select');
    select.innerHTML = students.map(s => `<option value="${s.id}">${s.fullName} (${s.grade})</option>`).join('');

    // Generate Month Options: Current, Past 2, Next 1
    const monthSelect = document.getElementById('fee-month-input');
    const options = [];
    
    for (let i = -2; i <= 1; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() + i);
      const mStr = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      options.push(mStr);
    }

    const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    monthSelect.innerHTML = options.map(opt => `
      <option value="${opt}" ${opt === currentMonth ? 'selected' : ''}>${opt}</option>
    `).join('');

    // Reset status fields
    document.getElementById('fee-status-select').value = "Unpaid";
    document.getElementById('fee-paid-group').style.display = "none";
    document.getElementById('fee-paid-input').value = 0;
    document.getElementById('fee-amount-input').value = 50;

    this.openModal('fee-modal');
  },

  // Create new Invoice submit handler
  handleFeeSubmit(e) {
    e.preventDefault();
    const studentId = document.getElementById('fee-student-select').value;
    const month = document.getElementById('fee-month-input').value;
    const amountDue = document.getElementById('fee-amount-input').value;
    const status = document.getElementById('fee-status-select').value;
    const amountPaid = document.getElementById('fee-paid-input').value;

    const feeData = {
      studentId: studentId,
      month: month,
      amountDue: amountDue,
      status: status,
      amountPaid: status === 'Paid' ? amountPaid : 0
    };

    Store.createFeeRecord(feeData);
    this.closeModal('fee-modal');

    // Refresh view
    if (this.currentView === 'fees') {
      this.navigateTo('fees');
    } else if (this.currentView === 'dashboard') {
      this.navigateTo('dashboard');
    }
  },

  // Batch Monthly Fee billing trigger
  triggerGenerateMonthlyFees() {
    const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const count = Store.generateMonthlyFeesForAll(currentMonth);

    alert(`Success! Generated monthly tuition invoices ($50) for ${count} active students for ${currentMonth}.`);
    
    // Refresh views
    if (this.currentView === 'fees') {
      this.navigateTo('fees');
    } else {
      this.navigateTo('dashboard');
    }
  },

  /* ==========================================================
   * 5. REPORTS AND AUDITING VIEW
   * ========================================================== */
  renderReports(container) {
    const students = Store.getStudents();
    const fees = Store.getFees();
    const activeStudents = students.filter(s => s.isActive);

    // Calculate aggregated metrics
    const totalInvoiced = fees.reduce((sum, f) => sum + parseFloat(f.amountDue), 0);
    const totalCollected = fees.filter(f => f.status === 'Paid').reduce((sum, f) => sum + parseFloat(f.amountPaid), 0);
    const outstanding = totalInvoiced - totalCollected;

    // Calculate students with low attendance (below 75% rate)
    const lowAttendanceList = [];
    activeStudents.forEach(student => {
      const summary = Store.getStudentAttendanceSummary(student.id);
      if (summary.rate < 75) {
        lowAttendanceList.push({
          id: student.id,
          fullName: student.fullName,
          grade: student.grade,
          rate: summary.rate
        });
      }
    });

    // Calculate students with outstanding payments
    const outstandingFeesList = [];
    activeStudents.forEach(student => {
      const studentFees = fees.filter(f => f.studentId === student.id && f.status === 'Unpaid');
      if (studentFees.length > 0) {
        const studentOutstandingTotal = studentFees.reduce((sum, f) => sum + (f.amountDue - f.amountPaid), 0);
        outstandingFeesList.push({
          id: student.id,
          fullName: student.fullName,
          grade: student.grade,
          phone: student.phone,
          pendingAmount: studentOutstandingTotal,
          invoiceCount: studentFees.length
        });
      }
    });

    // Formatting currency
    const formatCurrency = (val) => `$${parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;

    container.innerHTML = `
      <!-- Financial Aggregation cards -->
      <div class="report-stat-grid" style="margin-bottom: 32px;">
        <div class="glass-card text-center" style="border-top: 4px solid var(--info);">
          <span class="text-muted" style="font-size: 0.8rem; text-transform: uppercase; font-weight: 600;">Total Invoiced Amount</span>
          <p style="font-size: 1.8rem; font-weight: 700; color: var(--primary); margin-top: 8px;">${formatCurrency(totalInvoiced)}</p>
        </div>
        <div class="glass-card text-center" style="border-top: 4px solid var(--success);">
          <span class="text-muted" style="font-size: 0.8rem; text-transform: uppercase; font-weight: 600;">Total Collected Revenue</span>
          <p style="font-size: 1.8rem; font-weight: 700; color: var(--success); margin-top: 8px;">${formatCurrency(totalCollected)}</p>
        </div>
        <div class="glass-card text-center" style="border-top: 4px solid var(--danger);">
          <span class="text-muted" style="font-size: 0.8rem; text-transform: uppercase; font-weight: 600;">Total Outstanding Balance</span>
          <p style="font-size: 1.8rem; font-weight: 700; color: var(--danger); margin-top: 8px;">${formatCurrency(outstanding)}</p>
        </div>
      </div>

      <!-- Report Tables Section -->
      <div class="grid grid-cols-2 gap-24">
        
        <!-- Attendance Warnings -->
        <div class="glass-card">
          <div class="flex justify-between align-center" style="margin-bottom: 20px;">
            <h3 style="font-size: 1.1rem; color: var(--danger);">Attendance Warnings (&lt; 75%)</h3>
            <span class="badge badge-danger">${lowAttendanceList.length} Students</span>
          </div>
          
          <div style="max-height: 400px; overflow-y: auto; padding-right: 8px;">
            ${lowAttendanceList.length === 0 ? `
              <div class="text-center text-muted" style="padding: 40px 0;">
                <i data-feather="check-circle" style="color: var(--success); width: 32px; height: 32px; margin-bottom: 8px;"></i>
                <p>All active students have good attendance records.</p>
              </div>
            ` : lowAttendanceList.map(item => `
              <div class="report-warning-item ${item.rate < 60 ? '' : 'warning'} clickable" onclick="App.viewStudentProfile('${item.id}')">
                <div>
                  <strong style="font-size: 0.95rem; display: block;">${item.fullName}</strong>
                  <span class="text-muted" style="font-size: 0.75rem;">${item.id} • ${item.grade}</span>
                </div>
                <div style="text-align: right;">
                  <span class="badge ${item.rate < 60 ? 'badge-danger' : 'badge-warning'}" style="font-size: 0.85rem; padding: 4px 10px;">${item.rate}%</span>
                  <span class="text-muted" style="font-size: 0.7rem; display: block; margin-top: 4px;">Click to view log</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Financial Defaulters -->
        <div class="glass-card">
          <div class="flex justify-between align-center" style="margin-bottom: 20px;">
            <h3 style="font-size: 1.1rem; color: var(--warning);">Outstanding Tuition Bills</h3>
            <span class="badge badge-warning">${outstandingFeesList.length} Pending</span>
          </div>
          
          <div style="max-height: 400px; overflow-y: auto; padding-right: 8px;">
            ${outstandingFeesList.length === 0 ? `
              <div class="text-center text-muted" style="padding: 40px 0;">
                <i data-feather="check-circle" style="color: var(--success); width: 32px; height: 32px; margin-bottom: 8px;"></i>
                <p>No outstanding invoices found. All bills cleared!</p>
              </div>
            ` : outstandingFeesList.map(item => `
              <div class="attendance-batch-row" style="margin-bottom: 8px; background: rgba(255, 255, 255, 0.3);">
                <div>
                  <strong style="font-size: 0.95rem; display: block;">${item.fullName}</strong>
                  <span class="text-muted" style="font-size: 0.75rem;">${item.id} • ${item.grade} • ${item.invoiceCount} Bills</span>
                </div>
                <div class="flex align-center gap-16" style="gap: 12px;">
                  <div style="text-align: right;">
                    <span style="font-weight: 700; color: var(--danger); font-size: 1rem;">${formatCurrency(item.pendingAmount)}</span>
                  </div>
                  <button class="btn btn-primary btn-sm" style="padding: 6px 12px; font-size: 0.75rem;" onclick="App.triggerParentReminder('${item.fullName}', '${item.phone}', ${item.pendingAmount})">
                    Remind
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;

    feather.replace();
  },

  // Simulates sending reminder alert
  triggerParentReminder(studentName, phone, amount) {
    alert(`Reminder notification queued for parent of ${studentName}.\n\nRecipient: ${phone}\nMessage: "Salaam. This is a reminder from Dugsiga Manager that there is an outstanding tuition fee of $${amount} for your child. Please clear the balance at your earliest convenience. Jazaakallaah."`);
  }
};

// Start application on page load
window.addEventListener('DOMContentLoaded', () => {
  App.init();
});
