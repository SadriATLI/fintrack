import type { AppProps } from 'next/app';
import { ChakraProvider, Container, Heading } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ChakraProvider>
      <QueryClientProvider client={queryClient}>
        <Container maxW="container.lg" py={8}>
          <Heading as="h1" size="lg" mb={6}>
            FinTrack
          </Heading>
          <Component {...pageProps} />
        </Container>
      </QueryClientProvider>
    </ChakraProvider>
  );
}
