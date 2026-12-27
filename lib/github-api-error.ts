export class GitHubApiError extends Error {
  constructor(public readonly status: number) {
    super(`GitHub API ${status}`);
    this.name = "GitHubApiError";
  }
}

export function toLibraryWriteHttpStatus(error: unknown): number {
  if (!(error instanceof GitHubApiError)) return 502;
  if (error.status === 409 || error.status === 422) return 409;
  if (error.status === 404) return 404;
  return 502;
}

export function libraryWriteErrorMessage(status: number): string {
  if (status === 409) return "Kayıt eşzamanlı olarak değiştirildi. Güncel veriyi yeniden yükleyip tekrar deneyin.";
  if (status === 404) return "Güncellenecek kayıt bulunamadı.";
  return "GitHub üzerinde kayıt işlemi tamamlanamadı.";
}
