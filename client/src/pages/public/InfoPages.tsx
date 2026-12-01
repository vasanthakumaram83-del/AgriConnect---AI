import { Card, PageBanner, Button } from '../../components/ui/UI';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Sprout, Gavel, CheckCircle2, Mail, PhoneCall } from 'lucide-react';

export function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="OUR MISSION"
        title="About AgriConnect AI"
        subtitle="Empowering Farmers. Connecting Markets. Creating Better Prices."
      />
      <Card accent="green" className="space-y-4 text-gray-700 leading-relaxed">
        <p>
          <strong>AgriConnect AI</strong> was created to solve one of Indian agriculture&apos;s most persistent challenges: farmers receiving a fraction of consumer prices due to fragmented middlemen and opaque price discovery.
        </p>
        <p>
          Inspired by the JNNCE Agriculture Hackathon Problem Statement, our platform brings stock-market-style live bidding, AI-powered market intelligence, 22-language voice accessibility, loyalty rewards, and secure Razorpay-powered buyer wallets into a single unified ecosystem.
        </p>
      </Card>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    { icon: <Sprout className="w-5 h-5" />, t: '1. Free Farmer Registration', d: 'Farmers register in minutes with mobile OTP and zero fees, choosing any of 22 Indian languages.' },
    { icon: <CheckCircle2 className="w-5 h-5" />, t: '2. Crop Listing', d: 'Enter crop type, quantity, quality grade, harvest date, and minimum acceptable price.' },
    { icon: <Gavel className="w-5 h-5" />, t: '3. Live Buyer Competition', d: 'Verified buyers place real-time bids via Socket.IO. Outbid buyers receive instant alerts to raise offers.' },
    { icon: <ShieldCheck className="w-5 h-5" />, t: '4. Farmer Control & Settlement', d: 'Farmers compare all bids and click Accept Bid on the best offer. Transactions and loyalty rewards update automatically.' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="PLATFORM WORKFLOW"
        title="How AgriConnect AI Works"
        subtitle="Four transparent steps from farm harvest to verified digital settlement."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {steps.map((item) => (
          <Card key={item.t} accent="green" className="space-y-2 hover:shadow-md">
            <div className="w-10 h-10 rounded-xl bg-green-100 text-green-800 flex items-center justify-center">
              {item.icon}
            </div>
            <h2 className="text-lg font-bold text-gray-900">{item.t}</h2>
            <p className="text-sm text-gray-600">{item.d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="HELP & SUPPORT"
        title="Contact AgriConnect Support"
        subtitle="Dedicated assistance for farmers, buyers, and logistics partners."
      />
      <Card accent="green">
        {sent ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="text-emerald-800 font-bold text-lg">Thank you! Our agricultural support team will reach out shortly.</p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              toast.success('Message received!');
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Your Name</label>
              <input required className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400" placeholder="Enter your name" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile or Email</label>
              <div className="relative">
                <PhoneCall className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input required className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400" placeholder="Phone or email" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Message</label>
              <textarea required rows={4} className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400" placeholder="How can we help?" />
            </div>
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Mail className="w-4 h-4" /> Send Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="TRUST & SECURITY"
        title="Privacy Policy"
        subtitle="How AgriConnect AI protects farmer, buyer, and transaction data."
      />
      <Card accent="green" className="space-y-3 text-gray-700 text-sm leading-relaxed">
        <p>AgriConnect AI respects farmer and buyer privacy. Mobile numbers and location data are used strictly to facilitate verified agricultural trading, notifications, and logistics.</p>
        <p>Financial transactions are protected with server-side signature verification and immutable audit ledgers. Payment secrets are never stored or exposed in browser clients.</p>
      </Card>
    </div>
  );
}

export function Terms() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="PLATFORM RULES"
        title="Terms & Conditions"
        subtitle="Fair, transparent trading rules for all AgriConnect AI participants."
      />
      <Card accent="green" className="space-y-3 text-gray-700 text-sm leading-relaxed">
        <p>Farmer registration and crop listing on AgriConnect AI are completely free of charge.</p>
        <p>All bids placed by buyers are binding offers for the specified quantity and price. Farmer loyalty reward points represent platform loyalty credits redeemable for equipment discounts and are not loans or cash deposits.</p>
      </Card>
    </div>
  );
}
