import { useState } from 'react';
import { api } from '@/now/api';
import { Body, Button, Card, Copy, Field, Heading } from '@/now/ui';

const empty = { name: '', email: '', phone: '', subject: '', message: '' };
const fields = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone (optional)',
  subject: 'Subject',
  message: 'Message',
};

export default function ContactScreen() {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function send() {
    setBusy(true);
    setNotice('');
    try {
      await api('/contact', { method: 'POST', body: form });
      setForm(empty);
      setNotice('Your message was sent.');
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Body>
      <Card>
        <Heading size="lg">How can we help?</Heading>
        <Copy>Send us feedback, booking questions, or partnership inquiries.</Copy>
        {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
          <Field
            key={key}
            label={fields[key]}
            value={form[key]}
            onChangeText={(value) => setForm({ ...form, [key]: value })}
            multiline={key === 'message'}
            keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
          />
        ))}
        <Button
          active
          onPress={send}
          disabled={
            busy ||
            !form.name.trim() ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ||
            !form.subject.trim() ||
            !form.message.trim()
          }
        >
          {busy ? 'Sending…' : 'Send message'}
        </Button>
      </Card>
      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}
    </Body>
  );
}
