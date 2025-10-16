import Head from 'next/head';
import { Box, Text, Link as CLink } from '@chakra-ui/react';

export default function HomePage() {
  return (
    <>
      <Head>
        <title>FinTrack</title>
      </Head>
      <Box>
        <Text>Welcome to FinTrack. This is a scaffolded Next.js app.</Text>
        <Text mt={2}>
          Backend health endpoint: <CLink href={process.env.NEXT_PUBLIC_API_URL + '/health'}>{process.env.NEXT_PUBLIC_API_URL}/health</CLink>
        </Text>
      </Box>
    </>
  );
}
