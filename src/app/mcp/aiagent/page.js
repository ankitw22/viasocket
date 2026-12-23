import FAQSection from '@/components/faqSection/faqSection';
import React from 'react';
import NavbarServer from '../../components/navbar/NavbarServer';
import Footer from '@/components/footer/footer';
import ConditionalNavbar from '@/components/ConditionalLayout/ConditionalNavbar';
import ConditionalFooter from '@/components/ConditionalLayout/ConditionalFooter';
import MetaHeadComp from '@/components/metaHeadComp/metaHeadComp';
import BlogGrid from '../../components/blog/BlogGrid';
import Link from 'next/link';
import { getMCPAiAgentPageData } from '../../lib/mcp-data';
import { ogImages, twitterImages } from '@/app/lib/share-image';

export const runtime = 'edge';

export async function generateMetadata() {
    const { metaData } = await getMCPAiAgentPageData();

    return {
        title: metaData?.title || 'Give Your AI Agent Actions in 3,000+ Apps | viaSocket',
        description: metaData?.description || 'Your AI agent works in the apps your users connect. viaSocket handles sign-in, permissions and each action.',
        keywords: metaData?.keywords || 'MCP, AI agents, integrations',
        openGraph: {
            title: metaData?.title || 'Give Your AI Agent Actions in 3,000+ Apps | viaSocket',
            description: metaData?.description || 'Your AI agent works in the apps your users connect. viaSocket handles sign-in, permissions and each action.',
            images: ogImages('/mcp/aiagent', metaData?.image),
        },
        twitter: {
            card: 'summary_large_image',
            title: metaData?.title || 'Give Your AI Agent Actions in 3,000+ Apps | viaSocket',
            description: metaData?.description || 'Your AI agent works in the apps your users connect. viaSocket handles sign-in, permissions and each action.',
            images: twitterImages('/mcp/aiagent', metaData?.image),
        },
    };
}

export default async function MCPAiAgentPage() {
    const { footerData, faqData, metaData, blogData, navbarData } = await getMCPAiAgentPageData();

    return (
        <div className="cont pb-4 lg:gap-12 md:gap-12 gap-12">
            <MetaHeadComp metaData={metaData} page={'/mcp'} />
            <ConditionalNavbar>
                <NavbarServer navbarData={navbarData} utm={'/mcp'} />
            </ConditionalNavbar>

            <div className="cont gap-8 global-top-space pt-12">
                <div className="container cont">
                    <div className="w-full flex flex-col md:flex-row justify-center items-center gap-4 mb-12">
                        <div className="cont gap-4 w-full text-left">
                            <h1 className="h1">
                                <span className="text-accent"> Ditch MCP,</span> Embed Actions
                            </h1>
                            <h2 className="sub__h1">
                                Simpler than MCP—Embed gives your AI agents native superpowers, minus the technical
                                baggage
                            </h2>
                        </div>
                    </div>

                    <div className=" py-8">
                        <h2 className="text-3xl font-bold mb-6">Why choose Embed over MCP?</h2>
                        <ul className="space-y-4 text-xl list-disc  pl-6">
                            <li>Run your own MCP server for 3,000+ apps</li>
                            <li>Manage Servers for your users in your Agents</li>
                            <li>Secure Connection with Built-In Auth</li>
                            <li>No more context switching</li>
                            <li>Setup in Minutes without any complexity</li>
                        </ul>
                    </div>

                    <div className=" py-8">
                        <h2 className="text-3xl font-bold mb-6">Getting Started</h2>
                        <ul className="space-y-4 text-xl list-disc  pl-6">
                            <li>
                                <strong>Creating an MCP Client:</strong> Within your AI agent, you need to create a
                                component that acts as an MCP client
                            </li>
                            <li>
                                <strong>Embed MCP:</strong> In just a few lines of script, you can bring 3,000+ apps over
                                MCP into your AI Agent platform
                            </li>
                            <li>
                                <strong>Your AI Starts Acting in the Real World:</strong> Read emails, schedule
                                meetings, update tickets, and automate business tasks—all via your agent
                            </li>
                        </ul>
                    </div>

                    <div className=" py-8">
                        <h2 className="text-3xl font-bold mb-6">Why viaSocket MCP?</h2>
                        <ul className="space-y-4 text-xl">
                            <li className="flex gap-2 items-center">
                                <div className="h-3 w-3 bg-accent" /> One link, thousands of integrations
                            </li>
                            <li className="flex gap-2 items-center">
                                <div className="h-3 w-3 bg-accent" /> Zero custom backend development
                            </li>
                            <li className="flex gap-2 items-center">
                                <div className="h-3 w-3 bg-accent" /> Secure, scalable, and easy to embed
                            </li>
                            <li className="flex gap-2 items-center">
                                <div className="h-3 w-3 bg-accent" /> Supports built-in authentication flows
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
            <div className="container">
                <div className="cont md:p-12 p-6 border custom-border justify-start items-start gap-4 bg-white">
                    <div className="cont items-start gap-1">
                        <h2 className="h2 text-left">Ready to Embed?</h2>
                        <p className="sub__h1 text-left">
                            Start integrating viaSocket MCP today and give your users the power to connect their agents
                            with the tools they already use — no extra coding required.
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <Link href="https://viasocket.com/help/viaSocket-MCP">
                            <button className="btn btn-accent">View MCP Docs</button>
                        </Link>
                        <Link href="https://cal.id/team/viasocket/embed">
                            <button className="btn btn-accent">Schedule a Demo</button>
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
