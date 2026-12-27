const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
if (copyButton && copyStatus) {
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('bhigfhavee@gmail.com');
      copyStatus.textContent = 'Email copied.';
    } catch {
      copyStatus.textContent = 'Email: bhigfhavee@gmail.com';
    }
  });
}
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
