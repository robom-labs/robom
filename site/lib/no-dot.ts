// 화면 글의 가운뎃점은 쉼표로. "3·1절", "5·18"처럼 숫자 사이는 이름이라 그대로 둔다. 자료의 글은 바꾸지 않고 보일 때만 바꾼다.
export const noDot = (text: string) => text.replace(/\s+·\s+|(?<!\d)·|·(?!\d)/g, ", ").replace(/,\s{2,}/g, ", ");
