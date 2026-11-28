import React, { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Center,
  Container,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { AlertCircle, Warehouse } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the warehouse API. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Center mih="100vh" bg="#f1f5f9" p="md">
      <Container size={420} w="100%" p={0}>
        <Card withBorder shadow="sm" padding="xl" radius="md">
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <Group gap="xs" justify="center">
                <Warehouse size={28} color="#4f46e5" />
                <Title order={2}>GridFlow WMS</Title>
              </Group>
              <Text size="sm" c="dimmed" ta="center">
                Sign in to access the 5×5 shuttle warehouse floor and controls.
              </Text>

              {error && (
                <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
                  {error}
                </Alert>
              )}

              <TextInput
                label="Username"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.currentTarget.value)}
                autoComplete="username"
                required
              />

              <PasswordInput
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                autoComplete="current-password"
                required
              />

              <Button type="submit" fullWidth loading={submitting} mt="xs">
                Sign in
              </Button>
            </Stack>
          </form>
        </Card>
      </Container>
    </Center>
  );
}
