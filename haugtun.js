document.addEventListener('DOMContentLoaded', () => {
    const yearSpan = document.getElementById('year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    const ENQUIRY_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwjCf9TE9b8BnpEs8wUmzHU6xzPevHB8fPIL2WwpkNVsSOdA7ycA7a3mo7sg7ad22ch/exec';
    const viewer = document.querySelector('.card-viewer');
    const lightbox = document.querySelector('.lightbox');
    const closeTargets = document.querySelectorAll('[data-close="true"]');
    const siteHeader = document.querySelector('.site-header');
    const navToggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelectorAll('.page-nav .nav-link');
    const menuLinks = document.querySelectorAll('.page-nav a, .back-link');
    const sections = document.querySelectorAll('section[id]');
    const enquiryForm = document.querySelector('[data-enquiry-form]');
    const submitButton = document.querySelector('[data-submit-button]');
    const feedback = document.querySelector('[data-form-feedback]');

    /* ---------- Mobile navigation ---------- */
    if (siteHeader && navToggle) {
        const toggleIcon = navToggle.querySelector('use');

        const setMenuState = (isOpen) => {
            siteHeader.classList.toggle('is-open', isOpen);
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
            if (toggleIcon) toggleIcon.setAttribute('href', isOpen ? '#i-x' : '#i-menu');
        };

        navToggle.addEventListener('click', () => {
            setMenuState(navToggle.getAttribute('aria-expanded') !== 'true');
        });

        menuLinks.forEach((link) => link.addEventListener('click', () => setMenuState(false)));

        document.addEventListener('click', (event) => {
            if (siteHeader.classList.contains('is-open') && !siteHeader.contains(event.target)) {
                setMenuState(false);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && siteHeader.classList.contains('is-open')) {
                setMenuState(false);
                navToggle.focus();
            }
        });
    }

    /* ---------- Active section highlight ---------- */
    if ('IntersectionObserver' in window) {
        const scrollSpyObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = entry.target.getAttribute('id');
                navLinks.forEach((link) => {
                    const isActive = link.getAttribute('href') === `#${id}`;
                    link.classList.toggle('active', isActive);
                    if (isActive) link.setAttribute('aria-current', 'true');
                    else link.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-20% 0px -60% 0px', threshold: 0 });

        sections.forEach((section) => scrollSpyObserver.observe(section));
    }

    /* ---------- Card lightbox ---------- */
    if (viewer && lightbox) {
        const closeButton = lightbox.querySelector('.lightbox-close');

        const openLightbox = () => {
            lightbox.hidden = false;
            document.body.classList.add('lightbox-open');
            if (closeButton) closeButton.focus();
        };

        const closeLightbox = () => {
            if (lightbox.hidden) return;
            lightbox.hidden = true;
            document.body.classList.remove('lightbox-open');
            viewer.focus();
        };

        viewer.addEventListener('click', openLightbox);
        closeTargets.forEach((target) => target.addEventListener('click', closeLightbox));

        document.addEventListener('keydown', (event) => {
            if (lightbox.hidden) return;
            if (event.key === 'Escape') closeLightbox();
            // The close button is the only focusable control, so keep focus on it.
            if (event.key === 'Tab' && closeButton) {
                event.preventDefault();
                closeButton.focus();
            }
        });
    }

    /* ---------- Enquiry form ---------- */
    if (!enquiryForm || !submitButton || !feedback) return;

    const setFeedback = (message, tone) => {
        feedback.textContent = message;
        feedback.classList.remove('is-success', 'is-error');
        if (tone) feedback.classList.add(tone);
    };

    enquiryForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!enquiryForm.checkValidity()) {
            const firstInvalid = enquiryForm.querySelector(':invalid');
            enquiryForm.classList.add('was-validated');
            setFeedback('Please fill in the highlighted fields.', 'is-error');
            if (firstInvalid) firstInvalid.focus();
            return;
        }

        const formData = new FormData(enquiryForm);

        // Bots tend to fill every field; quietly pretend success.
        if (formData.get('company_website')) {
            enquiryForm.reset();
            setFeedback('Your enquiry has been submitted successfully. I will get back to you soon.', 'is-success');
            return;
        }
        formData.delete('company_website');

        if (!navigator.onLine) {
            setFeedback('You appear to be offline. Please check your connection or reach me on WhatsApp.', 'is-error');
            return;
        }

        formData.append('submitted_at', new Date().toISOString());

        submitButton.disabled = true;
        submitButton.textContent = 'Sending...';
        setFeedback('');

        try {
            // Google Apps Script does not send CORS headers, so the response is opaque.
            // A network failure still rejects, which is caught below.
            await fetch(ENQUIRY_ENDPOINT, {
                method: 'POST',
                mode: 'no-cors',
                body: new URLSearchParams(formData),
            });

            enquiryForm.reset();
            enquiryForm.classList.remove('was-validated');
            setFeedback('Your enquiry has been submitted successfully. I will get back to you soon.', 'is-success');

            if (typeof window.plausible === 'function') {
                window.plausible('Enquiry Submitted');
            }
        } catch (error) {
            setFeedback('Something went wrong while sending your enquiry. Please try again or contact me directly.', 'is-error');
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Send enquiry';
        }
    });
});
