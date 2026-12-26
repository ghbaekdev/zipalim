/** 게시하지 않은 글은 개발 서버에서만 열어 검토한다. */
export const showDrafts = process.env.NODE_ENV === 'development';
