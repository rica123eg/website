document.addEventListener('DOMContentLoaded', () => {
    const navButtons = [...document.querySelectorAll('.nav-btn')];
    const sections = [...document.querySelectorAll('.content-section')];

    const normalizePage = (value) => {
        return (value || '')
            .split('?')[0]
            .replace(/^\.\//, '')
            .replace(/^#/, '')
            .replace(/\\/g, '')
            .trim()
            .toLowerCase();
    };

    const isHomePage = (page) => {
        return page === '' || page === 'index.html' || page === 'home' || page === 'home.html';
    };

    const setActiveStates = (buttonToActivate) => {
        navButtons.forEach((button) => {
            const isActive = button === buttonToActivate;
            button.classList.toggle('active', isActive);
            if (isActive) {
                button.setAttribute('aria-current', 'page');
            } else {
                button.removeAttribute('aria-current');
            }
        });

        if (sections.length) {
            const targetSectionId = buttonToActivate?.dataset?.section;
            sections.forEach((section) => {
                const isActive = targetSectionId ? section.id === targetSectionId : section.classList.contains('active');
                section.classList.toggle('active', isActive);
            });
        }
    };

    const currentPage = normalizePage(window.location.pathname.split('/').pop() || 'index.html');

    navButtons.forEach((button) => {
        const href = normalizePage(button.getAttribute('href'));
        const isSectionLink = button.dataset.section;

        if (!isSectionLink) {
            const matchesCurrentPage =
                href === currentPage ||
                (isHomePage(currentPage) && isHomePage(href)) ||
                (href === 'index.html' && currentPage === 'home.html') ||
                (href === 'home.html' && currentPage === 'index.html');

            if (matchesCurrentPage) {
                setActiveStates(button);
            }
        }
    });

    navButtons.forEach((button) => {
        const sectionId = button.dataset.section;
        if (!sectionId) return;

        button.addEventListener('click', (event) => {
            event.preventDefault();
            const targetSection = document.getElementById(sectionId);

            if (!targetSection) return;

            sections.forEach((section) => {
                section.classList.toggle('active', section.id === sectionId);
            });

            navButtons.forEach((navButton) => {
                const isActive = navButton === button;
                navButton.classList.toggle('active', isActive);
                if (isActive) {
                    navButton.setAttribute('aria-current', 'page');
                } else {
                    navButton.removeAttribute('aria-current');
                }
            });

            history.replaceState(null, '', `#${sectionId}`);
        });
    });

    const hash = window.location.hash.replace('#', '').trim();
    if (hash) {
        const targetSection = document.getElementById(hash);
        const matchingNav = document.querySelector(`.nav-btn[data-section="${hash}"]`);

        if (targetSection) {
            sections.forEach((section) => {
                section.classList.toggle('active', section.id === hash);
            });
        }

        if (matchingNav) {
            navButtons.forEach((button) => {
                const isActive = button === matchingNav;
                button.classList.toggle('active', isActive);
                if (isActive) {
                    button.setAttribute('aria-current', 'page');
                } else {
                    button.removeAttribute('aria-current');
                }
            });
        }
    }

    const getGanttWorkdays = (activityId) => {
        const ganttRow = document.querySelector(`[data-gantt-activity="${activityId}"]`);
        const bar = ganttRow?.querySelector('.bar');
        const duration = bar?.getAttribute('style')?.match(/\/\s*span\s+(\d+)/i);

        if (!duration) {
            throw new Error(`Cannot calculate budget workdays: Gantt activity ${activityId} has no readable duration.`);
        }

        return Number(duration[1]) * 5;
    };

    const calculateBudget = () => {
        let grandTotal = 0;
        let totalHumanWorkdays = 0;

        document.querySelectorAll('[data-budget-category]').forEach((category) => {
            let categoryTotal = 0;

            category.querySelectorAll('tr').forEach((row) => {
                const quantityInput = row.querySelector('.budget-quantity');
                const durationInput = row.querySelector('.budget-duration');
                const unitCostInput = row.querySelector('.budget-unit-cost');
                const quantity = quantityInput ? Math.max(0, Number.parseFloat(quantityInput.value) || 0) : 1;
                const duration = durationInput ? Math.max(0, Number.parseFloat(durationInput.value) || 0) : 1;
                const unitCost = unitCostInput ? Math.max(0, Number.parseFloat(unitCostInput.value) || 0) : 0;
                let rowTotal;

                if (category.dataset.budgetCategory === 'human') {
                    const activityIds = (row.dataset.budgetActivities || '').split(',').map((activityId) => activityId.trim()).filter(Boolean);
                    const workdays = activityIds.reduce((total, activityId) => total + getGanttWorkdays(activityId), 0);
                    const workdaysCell = row.querySelector('.budget-workdays');

                    if (workdaysCell) {
                        workdaysCell.textContent = String(workdays);
                    }

                    totalHumanWorkdays += workdays * quantity;
                    rowTotal = workdays * quantity * unitCost;
                } else {
                    rowTotal = quantity * duration * unitCost;
                }

                const rowTotalCell = row.querySelector('.budget-row-total');
                if (rowTotalCell) {
                    rowTotalCell.textContent = rowTotal.toFixed(2);
                }

                categoryTotal += rowTotal;
            });

            const categoryTotalCell = document.getElementById(`${category.dataset.budgetCategory}-total`);
            if (categoryTotalCell) {
                categoryTotalCell.textContent = categoryTotal.toFixed(2);
            }

            grandTotal += categoryTotal;
        });

        const humanWorkdaysCell = document.getElementById('human-workdays');
        if (humanWorkdaysCell) {
            humanWorkdaysCell.textContent = String(totalHumanWorkdays);
        }

        const grandTotalCell = document.getElementById('grand-total');
        if (grandTotalCell) {
            grandTotalCell.textContent = grandTotal.toFixed(2);
        }
    };

    document.querySelectorAll('#budget input').forEach((input) => {
        input.addEventListener('input', calculateBudget);
    });

    calculateBudget();
});
