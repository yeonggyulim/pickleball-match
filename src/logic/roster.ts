/** 카톡 명단 붙여넣기를 이름 배열로 바꾼다. 쉼표·줄바꿈·공백 구분 지원. */
export function parseRoster(input: string): string[] {
  return input
    .split(/[\s,，、;；/|]+/)
    .map((raw) =>
      raw
        .replace(/^\s*(?:\d+[.)]\s*|[-•*·]+\s*)/, '')
        .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
        .trim(),
    )
    .filter((name) => name.length > 0 && !/^\d+[.)]?$/.test(name))
}

export const SAMPLE_NAMES = ['김철수', '이영희', '박민수', '최지우', '정다은', '한지훈', '오세훈', '윤아름']
