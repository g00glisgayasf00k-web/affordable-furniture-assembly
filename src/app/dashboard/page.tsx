import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getJobs(category?: string, location?: string) {
	const where: any = {};
	if (category) where.category = { name: { contains: category, mode: "insensitive" } };
	if (location) where.location = { contains: location, mode: "insensitive" };

	return prisma.jobRequest.findMany({
		where,
		include: { customer: { select: { name: true } }, category: true },
		orderBy: { createdAt: "desc" },
	});
}

async function getCategories() {
	return prisma.category.findMany({ orderBy: { name: "asc" } });
}

export default async function DashboardPage({
	searchParams,
}: {
	searchParams: { category?: string; location?: string };
}) {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "TRADESPERSON") {
		redirect("/signin");
	}

	const [jobs, categories] = await Promise.all([
		getJobs(searchParams.category, searchParams.location),
		getCategories(),
	]);

	return (
		<div className="max-w-6xl mx-auto py-10">
			<h1 className="text-2xl font-semibold mb-6">Available Jobs</h1>

			{/* Filters */}
			<div className="mb-6 p-4 bg-gray-50 rounded">
				<form method="GET" className="flex gap-4 flex-wrap">
					<div>
						<label className="block text-sm font-medium mb-1">Category</label>
						<select name="category" defaultValue={searchParams.category || ""} className="border p-2 rounded">
							<option value="">All Categories</option>
							{categories.map((cat) => (
								<option key={cat.id} value={cat.name}>
									{cat.name}
								</option>
							))}
						</select>
					</div>
					<div>
						<label className="block text-sm font-medium mb-1">Location</label>
						<input
							name="location"
							defaultValue={searchParams.location || ""}
							placeholder="Enter location"
							className="border p-2 rounded"
						/>
					</div>
					<button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
						Filter
					</button>
					<Link href="/dashboard" className="bg-gray-600 text-white px-4 py-2 rounded">
						Clear
					</Link>
				</form>
			</div>

			{/* Job Listings */}
			<div className="space-y-4">
				{jobs.length === 0 ? (
					<p className="text-gray-500 text-center py-8">No jobs found matching your criteria.</p>
				) : (
					jobs.map((job) => (
						<div key={job.id} className="border rounded p-6">
							<div className="flex justify-between items-start mb-4">
								<div>
									<h3 className="text-lg font-semibold">{job.title}</h3>
									<p className="text-gray-600">by {job.customer.name || "Anonymous"}</p>
									<p className="text-sm text-gray-500">{job.category.name}</p>
								</div>
								<div className="text-right">
									<p className="text-lg font-semibold">£{job.budget.toString()}</p>
									<p className="text-sm text-gray-500">{job.location}</p>
								</div>
							</div>
							<p className="text-gray-700 mb-4">{job.description}</p>
							<div className="flex gap-2">
								<Link
									href={`/jobs/${job.id}/quote`}
									className="bg-green-600 text-white px-4 py-2 rounded text-sm"
								>
									Submit Quote
								</Link>
								<Link
									href={`/jobs/${job.id}`}
									className="border border-gray-300 px-4 py-2 rounded text-sm"
								>
									View Details
								</Link>
							</div>
						</div>
					))
				)}
			</div>
		</div>
	);
}
