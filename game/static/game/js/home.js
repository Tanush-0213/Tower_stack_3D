// home.js - Handles UI logic for the main website
document.addEventListener('DOMContentLoaded', () => {
    const profileBtn = document.getElementById('profile-btn');
    const profileModal = document.getElementById('profile-modal');
    const closeBtnTop = document.getElementById('close-profile');
    const closeBtnBottom = document.getElementById('close-profile-bottom'); 

    // As long as the main button and modal exist, let's make them work!
    if(profileBtn && profileModal) {
        
        // Open Modal
        profileBtn.addEventListener('click', () => {
            profileModal.style.display = 'flex';
        });

        // Close Modal (Clicking the top X) - Only if it exists
        if(closeBtnTop) {
            closeBtnTop.addEventListener('click', () => {
                profileModal.style.display = 'none';
            });
        }

        // Close Modal (Clicking the bottom button) - Only if it exists
        if(closeBtnBottom) {
            closeBtnBottom.addEventListener('click', () => {
                profileModal.style.display = 'none';
            });
        }

        // Close Modal (Clicking the dark background outside the card)
        window.addEventListener('click', (event) => {
            if (event.target === profileModal) {
                profileModal.style.display = 'none';
            }
        });
    } else {
        console.log("Note: Profile button or modal not found on this page.");
    }
});

// --- GUEST HIGH SCORE LOGIC ---
const guestScoreContainer = document.getElementById('guest-score-container');
const guestBestScoreEl = document.getElementById('guest-best-score');
// If the guest score elements exist on the page...
if (guestScoreContainer && guestBestScoreEl) {
    const savedGuestScore = localStorage.getItem("towerHighScore");
    // If they have played before and have a score greater than 0
    if (savedGuestScore && parseInt(savedGuestScore) > 0) {
        guestBestScoreEl.innerText = savedGuestScore;
        guestScoreContainer.style.display = 'block'; // Unhide the score badge
    }
}