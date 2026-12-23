import FAQSection from '@/components/faqSection/faqSection';
import React from 'react';
import NavbarServer from '../../components/navbar/NavbarServer';
import Footer from '@/components/footer/footer';
import ConditionalNavbar from '@/components/ConditionalLayout/ConditionalNavbar';
import ConditionalFooter from '@/components/ConditionalLayout/ConditionalFooter';
import MetaHeadComp from '@/components/metaHeadComp/metaHeadComp';
import BlogGrid from '../../components/blog/BlogGrid';
import Link from 'next/link';
import { getMCPSaasPageData } from '../../lib/mcp-data';
import { ogImages, twitterImages } from '@/app/lib/share-image';

export const runtime = 'edge';

export async function generateMetadata() {
    const { metaData } = await getMCPSaasPageData();

    return {
        title: metaData?.title || 'MCP Server for Your SaaS Product | viaSocket',
        description: metaData?.description || 'Turn your product into an MCP server that users add to Claude, ChatGPT or Cursor. viaSocket hosts it and handles sign-in.',
        keywords: metaData?.keywords || 'MCP, SaaS, integrations, embed',
        openGraph: {
            title: metaData?.title || 'MCP Server for Your SaaS Product | viaSocket',
            description: metaData?.description || 'Turn your product into an MCP server that users add to Claude, ChatGPT or Cursor. viaSocket hosts it and handles sign-in.',
            images: ogImages('/mcp/saas', metaData?.image),
        },
        twitter: {
            card: 'summary_large_image',
            title: metaData?.title || 'MCP Server for Your SaaS Product | viaSocket',
            description: metaData?.description || 'Turn your product into an MCP server that users add to Claude, ChatGPT or Cursor. viaSocket hosts it and handles sign-in.',
            images: twitterImages('/mcp/saas', metaData?.image),
        },
    };
}

export default async function MCPSaasPage() {
    const { footerData, faqData, metaData, blogData, navbarData } = await getMCPSaasPageData();

    return (
        <div className="cont pb-4 lg:gap-12 md:gap-12 gap-12">
            <MetaHeadComp metaData={metaData} page={'/mcp'} />
            <ConditionalNavbar>
                <NavbarServer navbarData={navbarData} utm={'/mcp'} />
            </ConditionalNavbar>
            <div className="cont gap-8 global-top-space pt-12">
                <div className="container ">
                    <div className="w-full flex flex-col md:flex-row justify-center items-center gap-4 mb-12">
                        <div className="cont gap-4 w-full text-left">
                            <h1 className="h1">
                                Your App. <span className="text-accent"> Your MCP Server.</span> Zero Overhead
                            </h1>
                            <h2 className="sub__h1">
                                Get a dedicated MCP server URL inside your SaaS—fully managed, seamlessly integrated,
                                with built-in analytics and ready to scale
                            </h2>
                        </div>
                    </div>

                    <div className="py-8">
                        <h2 className="text-3xl font-bold mb-6">What You Can Enable for Your Customers</h2>
                        <ul className="space-y-4 text-xl list-disc  pl-6">
                            {' '}
                            {/* Added list-disc and padding */}
                            <li>
                                Let users perform actions inside your app through their AI agents (e.g., "Send invoice",
                                "Create lead", "Update task")
                            </li>
                            <li>Embed viaSocket MCP directly inside your product</li>
                            <li>Generate an MCP endpoint for their account</li>
                            <li>Trigger workflows from OpenAI, Claude, or any LLM</li>
                        </ul>
                    </div>
                </div>

                <div className="container py-8">
                    <h2 className="text-3xl font-bold mb-6">How It Works</h2>
                    <ul className="space-y-4 text-xl list-disc  pl-6">
                        <li>
                            <strong>You Provide APIs:</strong> viaSocket’s Plugin team will use your public APIs to
                            create MCP-compatible actions
                        </li>
                        <li>
                            <strong>We Build the Plug:</strong> We handle triggers, actions, and authentication using
                            our Plugin Builder
                        </li>
                        <li>
                            <strong>You Embed the MCP:</strong> Offer your users a prebuilt URL to generate their own
                            viaSocket MCP endpoint inside your product UI
                        </li>
                        <li>
                            <strong>Your App is Now AI-Ready:</strong> Your customers can connect LLMs and agents that
                            act on your app using natural language commands
                        </li>
                    </ul>
                </div>

                <div className="container py-8">
                    <h2 className="text-3xl font-bold mb-6">Benefits</h2>
                    <ul className="space-y-4 text-xl">
                        <li className="flex gap-2 items-center">
                            <div className="h-3 w-3 bg-accent" /> Make your app compatible with AI interfaces
                        </li>
                        <li className="flex gap-2 items-center">
                            <div className="h-3 w-3 bg-accent" /> Offer native MCP integration in your dashboard
                        </li>
                        <li className="flex gap-2 items-center">
                            <div className="h-3 w-3 bg-accent" /> Get discovered inside viaSocket’s ecosystem
                        </li>
                        <li className="flex gap-2 items-center">
                            <div className="h-3 w-3 bg-accent" />
                            No need to maintain integration logic
                        </li>
                        <li className="flex gap-2 items-center">
                            <div className="h-3 w-3 bg-accent" /> Grow retention by offering automation through AI
                            agents
                        </li>
                    </ul>
                </div>
            </div>

            <div className="container">
                <div className="cont gap-2 border custom-border md:p-12 p-6 bg-white">
                    <h2 className="h2 text-left">Build your app to be MCP-Ready</h2>
                    <p className="sub__h1">
                        List your app on the viaSocket Marketplace and connect it to AI assistants like Cursor, Claude,
                        Windsurf, and many others—enabling your users to perform actions within your app directly
                        through AI.
                    </p>
                    <Link
                        href="https://viasocket.com/help/developer-hub"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-accent"
                    >
                        Quick start guide
                    </Link>
                </div>
            </div>

            <div className="container">
                <div className="cont md:p-12 p-6 border custom-border justify-start items-start gap-4 bg-white">
                    <div className="cont gap-1 text-left">
                        <h2 className="h2">Join the Ecosystem</h2>
                        <p className="sub__h1">
                            Let your app become part of the AI-first workflow revolution.viaSocket handles the
                            automation layer. You focus on your core product.
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <Link href="https://cal.id/team/viasocket/mcp">
                            <button className="btn btn-accent">Schedule a Meeting</button>
                        </Link>
                    </div>
                </div>
            </div>

            <div className="container">
                <BlogGrid posts={blogData} />
            </div>
            <>
                {faqData?.length > 0 && <FAQSection faqData={faqData} faqName={'/index'} />}
                <ConditionalFooter>
                    <Footer footerData={footerData} />
                </ConditionalFooter>
            </>
        </div>
    );
}
