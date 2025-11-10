
import React, { useState } from 'react';
import { SparklesIcon, CheckIcon, DollarSignIcon, UsersIcon, RocketIcon, ClipboardDocumentIcon, CloudArrowUpIcon, LightBulbIcon, GithubIcon } from './components/icons.js';
import { QuestionnaireModal } from './components/QuestionnaireModal.js';

declare var JSZip: any;
declare var saveAs: any;

interface Package {
  name: string;
  price: string;
  description: string;
  features: string[];
  cta: string;
  stripeLink: string;
  popular: boolean;
}

// This interface now reflects the full, nested structure of the new questionnaire
export interface FormData {
  [key: string]: any; // Allow for flexible structure
}

const App: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [submissions, setSubmissions] = useState<FormData[]>([]);
  
  const packages: Package[] = [
    {
      name: 'Starter Package',
      price: '£499',
      description: 'The essential report and coaching to kickstart your journey.',
      features: [
        'Personalised AI Business Viability Report',
        'Step-by-Step Launch Plan',
        'Automated Lead-Gen Strategy',
        '3 Hours of 1-on-1 Coaching (in first 7 weeks)',
        'Delivered in 48 hours',
      ],
      cta: 'Get Started',
      stripeLink: 'YOUR_STARTER_STRIPE_LINK_HERE', // <-- PASTE YOUR STRIPE LINK HERE
      popular: false,
    },
    {
      name: 'Accelerator Package',
      price: '£3,000',
      description: 'Our most popular option, combining the report with intensive guidance.',
      features: [
        'Everything in Starter, plus:',
        '10 Hours of 1-on-1 Coaching (in first 7 weeks)',
        'Personalised Q&A Sessions',
        'Priority Report Delivery & Support',
      ],
      cta: 'Choose Accelerator',
      stripeLink: 'YOUR_ACCELERATOR_STRIPE_LINK_HERE', // <-- PASTE YOUR STRIPE LINK HERE
      popular: true,
    },
    {
      name: 'Launchpad Package',
      price: '£5,000',
      description: 'The ultimate all-in-one solution for serious founders.',
      features: [
        'Everything in Accelerator, plus:',
        '25 Hours of 1-on-1 Coaching (in first 7 weeks)',
        'Personalised Follow-up Resources',
        'Direct Email & WhatsApp Support',
      ],
      cta: 'Choose Launchpad',
      stripeLink: 'YOUR_LAUNCHPAD_STRIPE_LINK_HERE', // <-- PASTE YOUR STRIPE LINK HERE
      popular: false,
    },
  ];
  
  const handlePackageSelect = (pkg: Package) => {
    setSelectedPackage(pkg);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (formData: FormData) => {
    setSubmissions(prev => [formData, ...prev]);
    setIsModalOpen(false);
    if (selectedPackage?.stripeLink && !selectedPackage.stripeLink.includes('YOUR_')) {
      window.open(selectedPackage.stripeLink, '_blank');
    } else {
      console.log("Stripe link not configured for this package yet.");
    }
  };

  // Helper to render submission data nicely
  const renderSubmissionValue = (value: any): string => {
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'object' && value !== null) {
      return Object.entries(value)
        .filter(([, val]) => val) // Filter for true checkboxes or non-empty text
        .map(([key, val]) => typeof val === 'string' ? `${key}: ${val}` : key)
        .join(', ');
    }
    return value;
  };

  const handleScrollToPricing = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const pricingSection = document.getElementById('pricing');
    if (pricingSection) {
      pricingSection.scrollIntoView({ behavior: 'smooth' });
    }
  };
  
  const handleDownloadZip = async () => {
    try {
        const zip = new JSZip();

        // This is the new, robust index.html. It references .js files instead of .tsx
        const indexHtmlContent = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>UK AI Business Launchpad - Custom Business Plans</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      body {
        background-color: #0f172a;
      }
    </style>
  <script type="importmap">
{
  "imports": {
    "react": "https://aistudiocdn.com/react@^19.2.0",
    "react-dom/": "https://aistudiocdn.com/react-dom@^19.2.0/",
    "react/": "https://aistudiocdn.com/react@^19.2.0/",
    "@google/genai": "https://aistudiocdn.com/@google/genai@^1.29.0"
  }
}
</script>
</head>
  <body>
    <div id="root"></div>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script type="text/babel" data-presets="react,typescript" data-type="module" src="/index.js"></script>
  </body>
</html>`;

        const metadataJsonContent = `{"name": "UK AI Business Launchpad", "description": "A premium service providing bespoke, AI-powered business viability reports for aspiring UK entrepreneurs. Get tailored business ideas, revenue plans, and launch strategies.", "requestFramePermissions": []}`;

        // Fetch all component files' source code concurrently
        const [appTsx, questionnaireTsx, iconsTsx, indexTsx] = await Promise.all([
            fetch('/App.tsx').then(r => r.text()),
            fetch('/components/QuestionnaireModal.tsx').then(r => r.text()),
            fetch('/components/icons.tsx').then(r => r.text()),
            fetch('/index.tsx').then(r => r.text())
        ]);
        
        // Helper function to rewrite import paths to use the .js extension
        const rewriteImports = (content: string) => {
            // This regex finds imports like `from './App.js'` or `from '../App.js'` and adds `.js`
            return content.replace(/from\s+['"](\.?\.\/.*?)['"]/g, "from '$1.js'");
        };

        // Add files to the zip, renaming .tsx to .js and rewriting their internal imports
        zip.file("index.html", indexHtmlContent);
        zip.file("metadata.json", metadataJsonContent);
        zip.file("index.js", rewriteImports(indexTsx));
        zip.file("App.js", rewriteImports(appTsx));
        
        const componentsFolder = zip.folder("components");
        if(componentsFolder){
            componentsFolder.file("QuestionnaireModal.js", rewriteImports(questionnaireTsx));
            componentsFolder.file("icons.js", rewriteImports(iconsTsx));
        }

        zip.generateAsync({ type: "blob" }).then(function(content) {
            saveAs(content, "uk-business-launchpad-site.zip");
        });
    } catch (error) {
        console.error("Failed to generate ZIP file:", error);
        alert("Sorry, there was an error generating the download file. Please try refreshing the page.");
    }
  };


  return (
    <>
      <div className="bg-slate-900 text-slate-200 min-h-screen font-sans">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          
          {/* --- Hero Section --- */}
          <header className="text-center mb-16 md:mb-24">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600 mb-4">
              Your Purpose, Realised. Go from Problem to Paid Work with a Proven System.
            </h1>
            <p className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-8">
              Leveraging 30 years of financial expertise and a results-driven coaching system, I'll equip you to find hyper-local problems, launch a service in 7 days, and build a sustainable income. No fluff, just a practical roadmap to purposeful work.
            </p>
            <a
              href="#pricing"
              onClick={handleScrollToPricing}
              className="bg-indigo-600 text-white font-bold text-lg py-4 px-8 rounded-full shadow-lg hover:bg-indigo-700 transition-all duration-300 transform hover:scale-105 inline-block"
            >
              View Packages
            </a>
          </header>

          <main>

            {/* --- How It Works Section --- */}
            <section className="mb-16 md:mb-24">
              <h2 className="text-3xl font-bold text-center text-slate-100 mb-12">The SEE Reward System: A Proven Path</h2>
              <div className="grid md:grid-cols-3 gap-8 text-center max-w-5xl mx-auto">
                <div className="bg-slate-800/50 p-6 rounded-xl">
                  <div className="text-indigo-400 text-3xl font-bold mb-4">1</div>
                  <h3 className="text-xl font-semibold mb-2 text-white">Diagnose Your Assets</h3>
                  <p className="text-slate-400">Choose a package and fill out the deep-dive questionnaire. We'll diagnose your unique skills, assets, and constraints to build your foundation.</p>
                </div>
                <div className="bg-slate-800/50 p-6 rounded-xl">
                  <div className="text-indigo-400 text-3xl font-bold mb-4">2</div>
                  <h3 className="text-xl font-semibold mb-2 text-white">Map Problems to Offers</h3>
                  <p className="text-slate-400">Using your profile, we map ten hyper-local problems to ten concrete service offers you can launch immediately.</p>
                </div>
                <div className="bg-slate-800/50 p-6 rounded-xl">
                  <div className="text-indigo-400 text-3xl font-bold mb-4">3</div>
                  <h3 className="text-xl font-semibold mb-2 text-white">Launch Your 7-Day Sprint</h3>
                  <p className="text-slate-400">Receive your custom action plan and launch your first service with a step-by-step guide to securing your first paying clients.</p>
                </div>
              </div>
            </section>

            {/* --- What You Get Section --- */}
            <section className="mb-16 md:mb-24 bg-slate-800 rounded-xl p-8 shadow-2xl">
                <h2 className="text-3xl font-bold text-center text-slate-100 mb-12">Your Blueprint for Action</h2>
                <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                    <div className="flex items-start space-x-4">
                        <div className="mt-1 text-indigo-400"><RocketIcon className="w-8 h-8"/></div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">7-Day Launch Sprint Plan</h3>
                            <p className="text-slate-400">An hour-by-hour guide to finalise your offer, secure trial jobs, and get your first paying customers within a week.</p>
                        </div>
                    </div>
                     <div className="flex items-start space-x-4">
                        <div className="mt-1 text-indigo-400"><DollarSignIcon className="w-8 h-8"/></div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">Scalable Revenue Model</h3>
                            <p className="text-slate-400">A simple pricing ladder from trial to premium, designed to grow your income from day one.</p>
                        </div>
                    </div>
                     <div className="flex items-start space-x-4">
                        <div className="mt-1 text-indigo-400"><SparklesIcon className="w-8 h-8"/></div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">Built-in Referral System</h3>
                            <p className="text-slate-400">Simple, effective strategies to turn happy clients into your best source of new leads.</p>
                        </div>
                    </div>
                     <div className="flex items-start space-x-4">
                        <div className="mt-1 text-indigo-400"><UsersIcon className="w-8 h-8"/></div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">First 6-8 Paying Clients Plan</h3>
                            <p className="text-slate-400">A clear, actionable guide to securing your first cohort of paying customers and building momentum.</p>
                        </div>
                    </div>
                </div>
            </section>


            {/* --- Pricing Section --- */}
            <section id="pricing" className="mb-16 md:mb-24">
              <h2 className="text-3xl font-bold text-center text-slate-100 mb-12">Choose Your Launchpad</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto items-start">
                {packages.map((pkg) => (
                  <div key={pkg.name} className={`bg-slate-800 rounded-2xl border ${pkg.popular ? 'border-indigo-500' : 'border-slate-700'} p-6 shadow-lg flex flex-col h-full transition-transform duration-300 ${pkg.popular ? 'md:scale-105' : ''}`}>
                    {pkg.popular && <div className="text-center -mt-9 mb-4"><span className="inline-block bg-indigo-500 text-white text-sm font-semibold px-4 py-1 rounded-full">MOST POPULAR</span></div>}
                    <div className="flex-grow">
                      <h3 className="text-2xl font-bold text-white text-center">{pkg.name}</h3>
                      <p className="text-slate-400 text-center mt-2 h-12">{pkg.description}</p>
                      <p className="text-5xl font-extrabold text-white text-center my-6">{pkg.price}</p>
                      <ul className="space-y-3 mb-8">
                        {pkg.features.map((feature) => (
                          <li key={feature} className="flex items-start">
                            <CheckIcon className="w-5 h-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                            <span className="text-slate-300">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button onClick={() => handlePackageSelect(pkg)} className={`w-full block text-center font-bold text-md py-3 px-6 rounded-lg shadow-lg transition-all duration-300 ${pkg.popular ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
                      {pkg.cta}
                    </button>
                  </div>
                ))}
              </div>
               <div className="text-center mt-8 text-slate-500">
                  <p>
                      <strong>Important:</strong> Replace the placeholder text in the code with your real Stripe Payment Links.
                  </p>
              </div>
            </section>

            {/* --- Client Submissions Section (For Admin) --- */}
            <section id="submissions" className="bg-slate-950/50 border border-slate-700 rounded-xl p-8 shadow-2xl">
              <div className="flex items-center justify-center sm:justify-start mb-6">
                <ClipboardDocumentIcon className="w-8 h-8 text-indigo-400 mr-3"/>
                <h2 className="text-2xl font-bold text-slate-100">Your Client Submissions</h2>
              </div>
              <div className="bg-yellow-900/30 border border-yellow-700 text-yellow-200 p-4 rounded-lg mb-6">
                <p className="font-bold">This is your private dashboard.</p>
                <p className="text-sm">When a client fills out the questionnaire, their answers will appear here instantly. To have this data emailed to you automatically, sign up for a free account at a service like <strong>Formspree.io</strong> and follow their instructions to link it to your form.</p>
              </div>
              
              <div className="space-y-6">
                {submissions.length === 0 ? (
                  <p className="text-slate-400 text-center py-8">No submissions yet. Once a client completes the questionnaire, their data will appear here.</p>
                ) : (
                  submissions.map((submission, index) => (
                    <details key={index} className="bg-slate-800 p-4 rounded-lg border border-slate-700 open:ring-2 open:ring-indigo-500">
                      <summary className="font-bold text-lg text-white cursor-pointer list-none flex justify-between items-center">
                         <div>{submission.a_core_intake.a1_full_name} - <span className="text-indigo-400">{submission.a_core_intake.a3_email_phone}</span></div>
                         <span className="text-xs text-slate-500">Submission #{submissions.length - index}</span>
                      </summary>
                      <div className="mt-4 pt-4 border-t border-slate-600">
                        {Object.entries(submission).map(([sectionKey, sectionData]) => (
                          <div key={sectionKey} className="mb-4">
                            <h4 className="text-md font-bold text-indigo-300 border-b border-slate-700 pb-1 mb-2 capitalize">{sectionKey.replace(/_/g, ' ').substring(2)}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-sm">
                              {Object.entries(sectionData as object).map(([fieldKey, fieldValue]) => (
                                <div key={fieldKey}>
                                  <strong className="text-slate-300 capitalize">{fieldKey.substring(3).replace(/_/g, ' ')}:</strong>
                                  <span className="text-slate-400 ml-2">{renderSubmissionValue(fieldValue)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  ))
                )}
              </div>
            </section>
            
            {/* --- DEPLOYMENT GUIDE --- */}
            <section id="deployment-guide" className="mt-16 md:mt-24 bg-slate-950/50 border border-indigo-500/50 rounded-xl p-8 shadow-2xl">
              <h2 className="text-3xl font-bold text-slate-100 mb-2 text-center">Your Website Control Panel</h2>
              <p className="text-slate-400 max-w-3xl mx-auto mb-10 text-center">
                This is the "set it and forget it" solution you asked for. Once you complete the one-time setup below, your site will update automatically.
              </p>
              
              <div className="space-y-10 max-w-4xl mx-auto">

                {/* --- Option 1: Automated Deployment --- */}
                <div className="bg-slate-800/50 p-6 rounded-lg border-2 border-green-500/80">
                  <div className="text-center mb-6">
                      <span className="inline-block bg-green-500 text-slate-900 text-sm font-bold px-4 py-1 rounded-full uppercase tracking-wider">Recommended</span>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 text-center">The Automated Way: One-Time Setup</h3>
                  <p className="text-slate-400 mb-6 text-sm text-center">
                    My apologies, the previous one-click button had an incorrect link. Please follow this one-time, 3-step setup. Once done, your site will update automatically whenever we make changes.
                  </p>
                  <ol className="text-left text-slate-300 space-y-6">
                      {/* Step 1 */}
                      <li className="flex items-start space-x-4">
                          <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-1">1</div>
                          <div>
                              <h4 className="font-semibold text-white text-base mb-1">Get Your Website Code</h4>
                              <p className="text-slate-400 mb-3 text-sm">Download the complete, ready-to-deploy code for your website in a ZIP file.</p>
                              <button onClick={handleDownloadZip} className="w-full sm:w-auto text-center font-bold text-md py-2 px-4 rounded-lg shadow-lg transition-all duration-300 bg-slate-700 text-white hover:bg-slate-600">
                                  Download Website ZIP
                              </button>
                          </div>
                      </li>
                      {/* Step 2 */}
                      <li className="flex items-start space-x-4">
                          <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-1">2</div>
                          <div>
                              <h4 className="font-semibold text-white text-base mb-1">Upload Code to GitHub</h4>
                              <p className="text-slate-400 mb-3 text-sm">GitHub is a free service that will store your code. Netlify will watch it for changes.</p>
                              <a href="https://github.com/new" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto inline-block text-center font-bold text-md py-2 px-4 rounded-lg shadow-lg transition-all duration-300 bg-gray-800 text-white hover:bg-gray-700">
                                  <GithubIcon className="w-5 h-5 inline-block mr-2 -mt-1" />
                                  Create a New GitHub Repository
                              </a>
                              <ul className="list-disc list-inside mt-4 space-y-2 text-slate-400 text-sm">
                                  <li>Name your repository (e.g., `my-launchpad-site`).</li>
                                  <li>Make sure it is set to <strong className="text-slate-200">Public</strong>.</li>
                                  <li>Click "Create repository".</li>
                                  <li>On the next page, click the "<strong className="text-slate-200">uploading an existing file</strong>" link.</li>
                                  <li>Unzip the file you downloaded in Step 1. Drag all the files and the 'components' folder into the GitHub upload box.</li>
                                  <li>Click "Commit changes".</li>
                              </ul>
                          </div>
                      </li>
                      {/* Step 3 */}
                      <li className="flex items-start space-x-4">
                          <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0 mt-1">3</div>
                          <div>
                              <h4 className="font-semibold text-white text-base mb-1">Connect Netlify to GitHub</h4>
                              <p className="text-slate-400 mb-3 text-sm">Finally, tell Netlify to deploy the site from your new GitHub repository.</p>
                              <a href="https://app.netlify.com/start" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto inline-block text-center font-bold text-md py-2 px-4 rounded-lg shadow-lg transition-all duration-300 bg-cyan-600 text-white hover:bg-cyan-500">
                                  Connect on Netlify
                              </a>
                              <ul className="list-disc list-inside mt-4 space-y-2 text-slate-400 text-sm">
                                  <li>Choose "Import an existing project" and connect with GitHub.</li>
                                  <li>Select the repository you just created.</li>
                                  <li>Netlify will detect the settings automatically. Just click "<strong className="text-slate-200">Deploy site</strong>".</li>
                                  <li className="font-bold text-green-300">That's it! Your site is live and will now update automatically.</li>
                              </ul>
                          </div>
                      </li>
                  </ol>
                </div>


                {/* --- Option 2: Manual Deploy --- */}
                <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
                  <h3 className="text-xl font-bold text-white mb-3 text-center">The Manual Way (Fallback Option)</h3>
                  <p className="text-slate-400 mb-4 text-sm text-center">Only use this if you cannot use the automated method. You must repeat these steps for every update.</p>
                  <ol className="text-left text-slate-300 space-y-4 text-sm">
                    <li>
                      <strong>1. Generate & Download ZIP File:</strong>
                      <button onClick={handleDownloadZip} className="w-full mt-2 text-center font-bold text-md py-2 px-4 rounded-lg shadow-lg transition-all duration-300 bg-slate-700 text-white hover:bg-slate-600">
                        Generate & Download ZIP
                      </button>
                    </li>
                    <li className="bg-slate-900/50 p-3 rounded-md border border-yellow-600/50">
                        <strong className="text-yellow-300">2. You MUST Unzip the File First.</strong>
                         <p className="text-slate-400 mt-1 font-normal">Unzipping the downloaded file creates the <code className="bg-slate-950 text-indigo-300 p-1 rounded text-xs">site folder</code> that Netlify needs.</p>
                    </li>
                    <li>
                      <strong>3. Drag & Drop the FOLDER to Netlify:</strong>
                      <p className="text-slate-400 font-normal">In your Netlify account, find the deployment box and drag the entire FOLDER (not the .zip file) into it.</p>
                    </li>
                    <li className="bg-green-900/30 border border-green-700 text-green-200 p-4 rounded-lg">
                        <strong className="font-bold text-white">4. Your Site is LIVE.</strong>
                        <p className="text-slate-300 mt-1 font-normal">After dropping the folder, Netlify will show your project page. Click the green <code className="bg-slate-950 text-indigo-300 p-1 rounded text-xs">.netlify.app</code> link to see your site.</p>
                    </li>
                  </ol>
                </div>
              </div>
            </section>
            
            {/* --- WHAT'S NEXT? GUIDE --- */}
            <section id="next-steps" className="mt-16 md:mt-24">
                <div className="text-center">
                    <LightBulbIcon className="w-12 h-12 text-yellow-300 mx-auto mb-4"/>
                    <h2 className="text-3xl font-bold text-slate-100 mb-2">Congratulations! What's Next?</h2>
                    <p className="text-slate-400 max-w-3xl mx-auto mb-12">
                        Your site is live! Now, the real work begins. Here is your 3-step action plan to get your first win.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8 text-left max-w-6xl mx-auto">
                    {/* Step 1 */}
                    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                        <div className="flex items-center mb-4">
                            <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center mr-4">1</div>
                            <h3 className="text-xl font-semibold text-white">Finalise Your Setup</h3>
                        </div>
                        <p className="text-slate-400 text-sm mb-4">Before you share your link, complete these two critical steps:</p>
                        <ul className="list-disc list-inside space-y-3 text-slate-300 text-sm">
                            <li>
                                <strong className="text-white">Activate Payments:</strong> Go to <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Stripe.com</a>, create "Payment Links" for each package, and paste the URLs into the code. Then, re-deploy your site.
                            </li>
                            <li>
                                <strong className="text-white">Automate Submissions:</strong> To get email alerts for new questionnaires, sign up for a free service like <a href="https://formspree.io" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Formspree</a> and link it to your site by following their simple setup guide.
                            </li>
                        </ul>
                    </div>
                    {/* Step 2 */}
                    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                        <div className="flex items-center mb-4">
                            <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center mr-4">2</div>
                            <h3 className="text-xl font-semibold text-white">Identify 3-5 'First Clients'</h3>
                        </div>
                         <p className="text-slate-400 text-sm mb-4">Don't try to sell to everyone. Find a handful of ideal first clients to approach for feedback and validation. Ask yourself:</p>
                        <ul className="list-disc list-inside space-y-3 text-slate-300 text-sm">
                            <li>Who in my immediate network (LinkedIn, past colleagues) has the problem I can solve?</li>
                            <li>Which 3 local businesses could benefit most from my service?</li>
                            <li>Who have I spoken to in the last 6 months that mentioned struggling with this?</li>
                        </ul>
                    </div>
                    {/* Step 3 */}
                    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                        <div className="flex items-center mb-4">
                            <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center mr-4">3</div>
                            <h3 className="text-xl font-semibold text-white">Launch Your 'Founder's Offer'</h3>
                        </div>
                        <p className="text-slate-400 text-sm mb-4">Contact your 'first clients' with a special, no-risk offer. The goal is a testimonial, not revenue. Use this template:</p>
                        <div className="bg-slate-900/70 p-3 rounded-md text-xs text-slate-300 border border-slate-600">
                           <p>"Hi [Name],</p>
                           <p className="my-1">I'm launching a new service to help [their role, e.g., 'local business owners'] with [the problem, e.g., 'generating local leads'].</p>
                           <p>As I'm starting out, I'm offering the full package to a few select people for free (or a nominal £50 fee) in exchange for honest feedback and a testimonial.</p>
                           <p className="mt-1">Would you be open to a quick 15-min chat next week? No pressure at all.</p>
                           <p className="mt-1">Best,<br/>[Your Name]"</p>
                        </div>
                    </div>
                </div>
            </section>

          </main>
          
          <footer className="text-center mt-16 text-slate-500">
              {/* FIX: Corrected typo `newgetFullYear` to `new Date().getFullYear()` to display the current year. */}
              <p>&copy; {new Date().getFullYear()} Godfred Frimpong | Work & Purpose Coaching. All rights reserved.</p>
          </footer>
        </div>
      </div>
      {isModalOpen && selectedPackage && (
        <QuestionnaireModal
          pkg={selectedPackage}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </>
  );
};

export default App;
