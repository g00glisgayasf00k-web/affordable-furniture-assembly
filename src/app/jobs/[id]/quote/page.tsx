import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const QuoteSchema = z.object({
	amount: z.coerce.number().positive(),
	message: z.string().optional(),
});

async function submitQuote(formData: FormData, jobId: string) {
	"use server";
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "TRADESPERSON") {
		throw new Error("Unauthorized");
	}

	const parsed = QuoteSchema.safeParse(Object.fromEntries(formData as any));
	if (!parsed.success) {
		return { error: "Invalid input" };
	}

	const { amount, message } = parsed.data as any;

	// Check if job exists
	const job = await prisma.jobRequest.findUnique({ where: { id: jobId } });
	if (!job) {
		return { error: "Job not found" };
	}

	// Check if user already quoted this job
	const existingQuote = await prisma.quote.findFirst({
		where: { jobId, tradespersonId: (session.user as any).id },
	});
	if (existingQuote) {
		return { error: "You have already quoted this job" };
	}

	await prisma.quote.create({
		data: {
			amount,
			message: message || null,
			jobId,
			tradespersonId: (session.user as any).id,
		},
	});

	redirect("/dashboard");
}

async function getJob(jobId: string) {
	const job = await prisma.jobRequest.findUnique({
		where: { id: jobId },
		include: { customer: { select: { name: true } }, category: true },
	});
	return job;
}

export default async function QuotePage({ params }: { params: { id: string } }) {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "TRADESPERSON") {
		redirect("/signin");
	}

	const job = await getJob(params.id);
	if (!job) {
		redirect("/dashboard");
	}

	return (
		<div className="max-w-2xl mx-auto py-10">
			<h1 className="text-2xl font-semibold mb-6">Submit Quote</h1>

			{/* Job Details */}
			<div className="mb-8 p-6 bg-gray-50 rounded">
				<h2 className="text-xl font-semibold mb-2">{job.title}</h2>
				<p className="text-gray-600 mb-2">by {job.customer.name || "Anonymous"}</p>
				<p className="text-sm text-gray-500 mb-4">{job.category.name} • {job.location}</p>
				<p className="text-gray-700 mb-4">{job.description}</p>
				<p className="text-lg font-semibold">Budget: £{job.budget.toString()}</p>
			</div>

			{/* Quote Form */}
			<form action={submitQuote.bind(null, params.id)} className="space-y-4">
				<div>
					<label className="block text-sm font-medium mb-1">Your Quote Amount (£)</label>
					<input
						name="amount"
						type="number"
						step="0.01"
						className="w-full border p-2 rounded"
						required
					/>
				</div>
				<div>
					<label className="block text-sm font-medium mb-1">Message (Optional)</label>
					<textarea
						name="message"
						className="w-full border p-2 rounded"
						rows={4}
						placeholder="Add any additional details about your quote..."
					/>
				</div>
				<div className="flex gap-4">
					<button type="submit" className="bg-green-600 text-white px-6 py-2 rounded">
						Submit Quote
					</button>
					<a href="/dashboard" className="bg-gray-600 text-white px-6 py-2 rounded">
						Cancel
					</a>
				</div>
			</form>
		</div>
	);
}
