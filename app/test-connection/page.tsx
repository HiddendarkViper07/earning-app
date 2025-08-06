import ConnectionTest from "@/components/connection-test"

export default function TestConnectionPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">EarnMax Database Setup</h1>
          <p className="text-gray-600">Test your Supabase connection and verify database setup</p>
        </div>

        <ConnectionTest />

        <div className="mt-8 p-6 bg-white rounded-lg shadow-sm">
          <h2 className="text-xl font-bold mb-4">Setup Instructions:</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-green-600">✅ Step 1: Supabase Credentials (Complete)</h3>
              <p className="text-sm text-gray-600">Your Supabase URL and anon key have been configured.</p>
            </div>

            <div>
              <h3 className="font-medium">📋 Step 2: Run Database Setup</h3>
              <p className="text-sm text-gray-600 mb-2">
                Go to your Supabase Dashboard → SQL Editor and run the complete setup script:
              </p>
              <div className="bg-gray-100 p-3 rounded text-sm font-mono">scripts/00-complete-database-setup.sql</div>
            </div>

            <div>
              <h3 className="font-medium">🔐 Step 3: Admin Login</h3>
              <p className="text-sm text-gray-600">After setup, you can login as admin with:</p>
              <div className="bg-blue-50 p-3 rounded text-sm">
                <p>
                  <strong>Email:</strong> admin1@gmail.com
                </p>
                <p>
                  <strong>Password:</strong> admin123
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
