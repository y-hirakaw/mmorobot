/** 本人が入力した文字を、画面の組み立てに混ぜても安全にする */
export const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
