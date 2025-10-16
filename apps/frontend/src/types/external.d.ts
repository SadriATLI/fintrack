declare module '@tanstack/react-query' {
  export class QueryClient {}
  export const QueryClientProvider: any;
}

declare module '@chakra-ui/react' {
  export const ChakraProvider: any;
  export const Container: any;
  export const Heading: any;
  export const Box: any;
  export const Text: any;
  export const Link: any;
}

declare module 'next';

declare module 'next/app' {
  export interface AppProps {
    Component: any;
    pageProps: any;
  }
}

declare module 'next/head' {
  const Head: any;
  export default Head;
}

declare module 'react';
declare module 'react-dom';
