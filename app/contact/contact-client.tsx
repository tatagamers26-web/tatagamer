"use client";

import { useState } from "react";
import { Icon } from "../ui-icon";
import { useI18n } from "@/components/i18n/LanguageProvider";

const INITIAL_FORM = {
  name: "",
  email: "",
  subject: "General Inquiry",
  message: "",
  website: "",
};

export function ContactClient() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  const email = "hello@tatagamer.com";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const name = formData.name.trim();
    const senderEmail = formData.email.trim();
    const message = formData.message.trim();
    if (!name || !senderEmail || !message) {
      setError("Please fill in your name, email, and message.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: senderEmail,
          subject: formData.subject,
          message,
          website: formData.website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not send your message. Please try again.");
        return;
      }

      setFormSubmitted(true);
      setFormData(INITIAL_FORM);
    } catch {
      setError("Network error while sending your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Big Hero Email */}
      <div className="relative group inline-flex items-center gap-3">
        <a
          href={`mailto:${email}`}
          className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-[#06373b] hover:text-[#009cff] transition-colors tracking-tight select-all text-center"
        >
          {email}
        </a>
      </div>

      {/* Button to open Contact Form */}
      {!showForm ? (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="mt-2 px-6 py-2.5 rounded-full bg-white text-[#06373b] font-bold text-xs shadow-md hover:bg-teal-50 transition cursor-pointer"
        >
          {t.sendMessageDirect}
        </button>
      ) : (
        <div className="w-full max-w-lg mt-4 bg-white rounded-[28px] p-6 sm:p-8 shadow-xl text-left border border-zinc-100 animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-100">
            <h3 className="text-lg font-bold text-[#06373b]">{t.sendMessage}</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label={t.close}
              className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <Icon name="close" className="w-5 h-5" />
            </button>
          </div>

          {formSubmitted ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center mb-3">
                <span className="text-xl font-bold">✓</span>
              </div>
              <h4 className="text-lg font-bold text-[#06373b]">{t.messageSent}</h4>
              <p className="text-xs text-zinc-500 mt-1">
                {t.messageSentDesc}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFormSubmitted(false);
                  setShowForm(false);
                }}
                className="mt-6 px-5 py-2 rounded-full bg-[#009cff] text-white text-xs font-bold shadow hover:bg-sky-600 transition"
              >
                {t.done}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Hidden honeypot field to catch spam bots */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={formData.website}
                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                className="hidden"
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1"
                >
                  {t.yourName}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={t.enterYourName}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-[#06373b] focus:outline-none focus:ring-2 focus:ring-[#009cff]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1"
                >
                  {t.emailAddress}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={200}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="yourname@example.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-[#06373b] focus:outline-none focus:ring-2 focus:ring-[#009cff]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1"
                >
                  {t.topic}
                </label>
                <select
                  id="contact-subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-[#06373b] focus:outline-none focus:ring-2 focus:ring-[#009cff]"
                >
                  <option value="General Inquiry">{t.topicGeneral}</option>
                  <option value="Game Support">{t.topicSupport}</option>
                  <option value="Developer Partnership">{t.topicDeveloper}</option>
                  <option value="Press & Media">{t.topicPress}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1"
                >
                  {t.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  required
                  minLength={5}
                  maxLength={3000}
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={t.messagePlaceholder}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-[#06373b] focus:outline-none focus:ring-2 focus:ring-[#009cff] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full py-3 rounded-xl bg-[#009cff] text-white font-extrabold text-sm shadow-md hover:bg-sky-600 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? t.sending : t.sendMessage}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
