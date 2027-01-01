/** Copies text. The modern way is missing on plain http pages, so there is an older one to fall back on. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    box.readOnly = true;
    box.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text';
    document.body.append(box);
    box.select();
    box.setSelectionRange(0, text.length); // iOS ignores select() on its own
    const copied = document.execCommand('copy');
    box.remove();
    return copied;
  }
}
