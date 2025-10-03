import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getJob(jobId: string) {
	return prisma.jobRequest.findUnique({
		where: { id: jobId },
		include: {
			customer: { select: { name: true, email: true } },
			category: true,
			quotes: {
				include: {
					tradesperson: { select: { name: true, email: true } },
				},
				orderBy: { createdAt: "desc" },
			},
		},
	});
}

async function acceptQuote(quoteId: string) {
	"use server";
	const session = await auth();
	if (!session?.user) {
		throw new Error("Unauthorized");
	}

	// Get the quote and job
	const quote = await prisma.quote.findUnique({
		where: { id: quoteId },
		include: { job: true },
	});

	if (!quote || quote.job.customerId !== (session.user as any).id) {
		throw new Error("Access denied");
	}

	// Accept the quote
	await prisma.quote.update({
		where: { id: quoteId },
		data: { accepted: true },
	});

	// Create conversation for messaging
	await prisma.conversation.upsert({
		where: { jobId: quote.jobId },
		create: { jobId: quote.jobId },
		update: {},
	});

	redirect(`/jobs/${quote.jobId}/messages`);
}

export default async function JobPage({ params }: { params: { id: string } }) {
	const session = await auth();
	if (!session?.user) {
		redirect("/signin");
	}

	const job = await getJob(params.id);
	if (!job) {
		redirect("/dashboard");
	}

	const isCustomer = job.customerId === (session.user as any).id;
	const userQuote = job.quotes.find(
		(quote) => quote.tradespersonId === (session.user as any).id
	);

	return (
		<div className="max-w-4xl mx-auto py-10">
			<h1 className="text-2xl font-semibold mb-6">{job.title}</h1>

			{/* Job Details */}
			<div className="mb-8 p-6 bg-gray-50 rounded">
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
					<div>
						<p className="text-sm text-gray-500">Category</p>
						<p className="font-medium">{job.category.name}</p>
					</div>
					<div>
						<p className="text-sm text-gray-500">Location</p>
						<p className="font-medium">{job.location}</p>
					</div>
					<div>
						<p className="text-sm text-gray-500">Budget</p>
						<p className="font-medium">£{job.budget.toString()}</p>
					</div>
					<div>
						<p className="text-sm text-gray-500">Posted by</p>
						<p className="font-medium">{job.customer.name || job.customer.email}</p>
					</div>
				</div>
				<div>
					<p className="text-sm text-gray-500 mb-2">Description</p>
					<p className="text-gray-700">{job.description}</p>
				</div>
			</div>

			{/* Quotes Section */}
			<div className="mb-8">
				<h2 className="text-xl font-semibold mb-4">Quotes ({job.quotes.length})</h2>
				{job.quotes.length === 0 ? (
					<p className="text-gray-500">No quotes yet.</p>
				) : (
					<div className="space-y-4">
						{job.quotes.map((quote) => (
							<div key={quote.id} className="border rounded p-4">
								<div className="flex justify-between items-start mb-2">
									<div>
										<p className="font-medium">
											{quote.tradesperson.name || quote.tradesperson.email}
										</p>
										<p className="text-lg font-semibold">£{quote.amount.toString()}</p>
									</div>
									<div className="text-right">
										{quote.accepted && (
											<span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">
												Accepted
											</span>
										)}
									</div>
								</div>
								{quote.message && (
									<p className="text-gray-600 mb-2">{quote.message}</p>
								)}
								<p className="text-sm text-gray-500">
									{new Date(quote.createdAt).toLocaleString()}
								</p>

								{/* Customer actions */}
								{isCustomer && !quote.accepted && (
									<div className="mt-4 flex gap-2">
										<form action={acceptQuote.bind(null, quote.id)}>
											<button
												type="submit"
												className="bg-green-600 text-white px-4 py-2 rounded text-sm"
											>
												Accept Quote
											</button>
										</form>
									</div>
								)}

								{/* Tradesperson actions */}
								{userQuote?.id === quote.id && quote.accepted && (
									<div className="mt-4">
										<Link
											href={`/jobs/${job.id}/messages`}
											className="bg-blue-600 text-white px-4 py-2 rounded text-sm"
										>
											Start Conversation
										</Link>
									</div>
								)}
							</div>
						))}
					</div>
				)}
			</div>

			{/* Navigation */}
			<div className="flex gap-4">
				<Link href="/dashboard" className="bg-gray-600 text-white px-4 py-2 rounded">
					Back to Dashboard
				</Link>
				{isCustomer && job.quotes.length > 0 && (
					<Link
						href={`/jobs/${job.id}/messages`}
						className="bg-blue-600 text-white px-4 py-2 rounded"
					>
						View Messages
					</Link>
				)}
			</div>
		</div>
	);
}
