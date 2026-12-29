declare module '*.css';

declare module '*.sql' {
  const sql: string;
  export default sql;
}

declare module '*.png' {
  const image: number;
  export default image;
}
