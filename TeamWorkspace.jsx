import React, { useState, useEffect } from 'react';
import { ChevronDown, Plus, MessageSquare, Calendar, FileText, Send, ThumbsUp, Reply, X, Clock, User, Zap, TrendingUp, AlertCircle, CheckCircle2, Activity } from 'lucide-react';

const GES_COLORS = {
  bronze: '#e27124',
  gold: '#f7bc55',
  lightBlue: '#7dc3cd',
  darkNavy: '#063c59',
  lightNavy: '#0c2536',
  lightGreen: '#c3d735',
  lightGray: '#9ca3af',
  white: '#ffffff',
  slate50: '#f8fafc',
  slate100: '#f1f5f9',
  slate200: '#e2e8f0',
  slate600: '#475569',
  slate700: '#334155',
  slate900: '#0f172a'
};

export default function TeamWorkspace() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [emailResponses, setEmailResponses] = useState([]);
  const [meetingNotes, setMeetingNotes] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);
  const [sops, setSOPs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('');
  const [loading, setLoading] = useState(false);
  const [authState, setAuthState] = useState('login'); // 'login' | 'admin' | 'member'
  const [adminLoginAttempt, setAdminLoginAttempt] = useState('');
  const [memberLoginAttempt, setMemberLoginAttempt] = useState('');
  const [adminError, setAdminError] = useState('');
  const [memberError, setMemberError] = useState('');

  // Password authentication handlers
  const ADMIN_PASSWORD = 'admin123'; // Default admin password - should be changed on first login
  const MEMBER_PASSWORD = 'member123'; // Default member password - should be changed by admin

  const handleAdminLogin = () => {
    setAdminError('');
    if (adminLoginAttempt === ADMIN_PASSWORD) {
      setAuthState('admin');
      setAdminLoginAttempt('');
    } else {
      setAdminError('Incorrect admin password. Please try again.');
      setAdminLoginAttempt('');
    }
  };

  const handleMemberLogin = () => {
    setMemberError('');
    if (memberLoginAttempt === MEMBER_PASSWORD) {
      setAuthState('member');
      setMemberLoginAttempt('');
    } else {
      setMemberError('Incorrect team member password. Please try again.');
      setMemberLoginAttempt('');
    }
  };

  const handleLogout = () => {
    setAuthState('login');
    setAdminLoginAttempt('');
    setMemberLoginAttempt('');
    setAdminError('');
    setMemberError('');
  };

  // Demo data initialization
  useEffect(() => {
    setSOPs([
      {
        id: 1,
        title: 'Client Onboarding Process',
        category: 'Operations',
        lastUpdated: '2025-01-15',
        content: 'Step 1: Receive client inquiry...',
        comments: [
          { id: 1, author: 'Sarah', text: 'Should we add timeline expectations?', timestamp: '2 days ago' }
        ]
      },
      {
        id: 2,
        title: 'Invoice & Payment Procedures',
        category: 'Finance',
        lastUpdated: '2025-01-20',
        content: 'Invoices should be sent within 24 hours of project completion...',
        comments: [
          { id: 1, author: 'Mike', text: 'Need to update payment terms', timestamp: '1 day ago' }
        ]
      }
    ]);

    setProjectTasks([
      { id: 1, title: 'Q1 Marketing Campaign', status: 'in-progress', priority: 'high', dueDate: '2025-03-15' },
      { id: 2, title: 'Website Redesign', status: 'in-progress', priority: 'high', dueDate: '2025-02-28' },
      { id: 3, title: 'Team Training Session', status: 'pending', priority: 'medium', dueDate: '2025-02-10' }
    ]);

    setEmailResponses([
      {
        id: 1,
        clientName: 'Acme Corp',
        subject: 'Project Update Request',
        clientEmail: 'Hello, could you provide an update on our project?',
        response: 'Thank you for reaching out. Our team has made significant progress this week...',
        timestamp: '2 hours ago',
        status: 'sent'
      }
    ]);
  }, []);

  const callClaudeAPI = async (prompt, type) => {
    setLoading(true);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            { role: "user", content: prompt }
          ],
        })
      });

      const data = await response.json();
      const textContent = data.content?.find(item => item.type === "text")?.text || "";
      return textContent;
    } catch (error) {
      console.error("API Error:", error);
      return "Error generating content. Please try again.";
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateEmailResponse = async (formData) => {
    const prompt = `You are a professional business email writer. Based on the following client email and company information, write a professional, friendly response.

Client Email: "${formData.clientEmail}"

Company Documents/Info: ${formData.documents}

Write a concise, professional response that addresses their concerns and maintains our professional tone. Keep it to 2-3 paragraphs.`;

    const generatedResponse = await callClaudeAPI(prompt, 'email');
    
    const newResponse = {
      id: emailResponses.length + 1,
      clientName: formData.clientName,
      subject: formData.subject,
      clientEmail: formData.clientEmail,
      response: generatedResponse,
      timestamp: 'just now',
      status: 'draft'
    };
    
    setEmailResponses([newResponse, ...emailResponses]);
    setShowForm(false);
  };

  const handleGenerateMeetingSummary = async (formData) => {
    const prompt = `You are a professional meeting note summarizer. Please analyze the following meeting notes and:
1. Create a concise executive summary (2-3 bullet points)
2. Extract action items with owners
3. Identify any blockers or risks

Meeting Notes:
${formData.notes}

Format the response with clear sections for Summary, Action Items, and Blockers.`;

    const generatedSummary = await callClaudeAPI(prompt, 'meeting');
    
    const newMeeting = {
      id: meetingNotes.length + 1,
      title: formData.meetingTitle,
      date: new Date().toLocaleDateString(),
      summary: generatedSummary,
      attendees: formData.attendees.split(',').map(a => a.trim()),
      actionItems: []
    };
    
    setMeetingNotes([newMeeting, ...meetingNotes]);
    
    // Auto-create project tasks from meeting
    if (formData.createTasks) {
      const taskPrompt = `From this meeting summary, extract 2-3 specific, actionable tasks that should be added to a project board:

${generatedSummary}

Format as JSON array with objects containing: { title, priority, estimatedDays }`;
      
      const tasksText = await callClaudeAPI(taskPrompt, 'tasks');
      try {
        const tasks = JSON.parse(tasksText);
        tasks.forEach((task, idx) => {
          setTimeout(() => {
            setProjectTasks(prev => [...prev, {
              id: prev.length + 1,
              title: task.title,
              status: 'pending',
              priority: task.priority?.toLowerCase() || 'medium',
              dueDate: new Date(Date.now() + task.estimatedDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            }]);
          }, idx * 100);
        });
      } catch (e) {
        console.log("Could not parse tasks");
      }
    }
    
    setShowForm(false);
  };

  const handleSOPComment = (sopId, comment) => {
    setSOPs(sops.map(sop => 
      sop.id === sopId 
        ? {
            ...sop,
            comments: [...sop.comments, {
              id: sop.comments.length + 1,
              author: 'Current User',
              text: comment,
              timestamp: 'just now'
            }]
          }
        : sop
    ));
  };

  // Dashboard Component
  const DashboardSection = () => {
    const draftEmails = emailResponses.filter(e => e.status === 'draft').length;
    const sentEmails = emailResponses.filter(e => e.status === 'sent').length;
    const inProgressTasks = projectTasks.filter(t => t.status === 'in-progress').length;
    const pendingTasks = projectTasks.filter(t => t.status === 'pending').length;
    const highPriorityTasks = projectTasks.filter(t => t.priority === 'high').length;
    
    // Combine all activities
    const allActivities = [
      ...emailResponses.map(e => ({
        type: 'email',
        title: `Email: ${e.clientName}`,
        description: e.subject,
        timestamp: e.timestamp,
        status: e.status,
        icon: MessageSquare
      })),
      ...meetingNotes.map(m => ({
        type: 'meeting',
        title: `Meeting: ${m.title}`,
        description: `${m.attendees.length} attendees`,
        timestamp: m.date,
        status: 'completed',
        icon: Calendar
      })),
      ...projectTasks.map(t => ({
        type: 'task',
        title: `Task: ${t.title}`,
        description: `Due ${t.dueDate}`,
        timestamp: t.dueDate,
        status: t.status,
        priority: t.priority,
        icon: CheckCircle2
      }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10);

    const StatCard = ({ icon: Icon, label, value, color, subtext }) => (
      <div className="bg-white rounded-lg border-2 p-6 hover:shadow-md transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium" style={{color: GES_COLORS.lightGray}}>{label}</p>
            <p className="text-3xl font-bold mt-2" style={{color: GES_COLORS.darkNavy}}>{value}</p>
            {subtext && <p className="text-xs mt-1" style={{color: GES_COLORS.lightGray}}>{subtext}</p>}
          </div>
          <div className="p-3 rounded-lg" style={{backgroundColor: color}}>
            <Icon className="text-white" size={24} />
          </div>
        </div>
      </div>
    );

    return (
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h2 className="text-3xl font-bold mb-2" style={{color: GES_COLORS.darkNavy}}>Welcome Back!</h2>
          <p style={{color: GES_COLORS.lightGray}}>Here's your workspace overview at a glance</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            icon={MessageSquare}
            label="Email Responses"
            value={emailResponses.length}
            color={GES_COLORS.bronze}
            subtext={`${draftEmails} draft, ${sentEmails} sent`}
          />
          <StatCard 
            icon={Calendar}
            label="Meetings"
            value={meetingNotes.length}
            color={GES_COLORS.lightBlue}
            subtext={`${meetingNotes.reduce((acc, m) => acc + m.attendees.length, 0)} total attendees`}
          />
          <StatCard 
            icon={CheckCircle2}
            label="Active Tasks"
            value={inProgressTasks}
            color={GES_COLORS.lightGreen}
            subtext={`${pendingTasks} pending`}
          />
          <StatCard 
            icon={AlertCircle}
            label="High Priority"
            value={highPriorityTasks}
            color={GES_COLORS.darkNavy}
            subtext={`Tasks requiring attention`}
          />
        </div>

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border-2 overflow-hidden" style={{borderColor: GES_COLORS.slate200}}>
              <div className="border-b-2 p-6" style={{borderBottomColor: GES_COLORS.slate200, backgroundColor: GES_COLORS.slate50}}>
                <h3 className="text-lg font-bold flex items-center gap-2" style={{color: GES_COLORS.darkNavy}}>
                  <Activity size={22} />
                  Recent Activity
                </h3>
              </div>
              
              <div className="max-h-96 overflow-y-auto" style={{borderColor: GES_COLORS.slate200}}>
                {allActivities.length === 0 ? (
                  <div className="p-8 text-center" style={{color: GES_COLORS.lightGray}}>
                    <p>No activity yet. Create an email, meeting, or task to get started!</p>
                  </div>
                ) : (
                  allActivities.map((activity, idx) => {
                    const ActivityIcon = activity.icon;
                    const getStatusStyle = (status) => {
                      const styles = {
                        'draft': { bg: '#fef08a', color: GES_COLORS.bronze },
                        'sent': { bg: '#d1fae5', color: '#10b981' },
                        'completed': { bg: '#bfdbfe', color: GES_COLORS.darkNavy },
                        'in-progress': { bg: '#a5f3fc', color: GES_COLORS.lightBlue },
                        'pending': { bg: GES_COLORS.slate100, color: GES_COLORS.slate700 }
                      };
                      return styles[status] || styles['pending'];
                    };
                    const priorityColors = {
                      'high': GES_COLORS.bronze,
                      'medium': GES_COLORS.gold,
                      'low': GES_COLORS.lightGreen
                    };

                    return (
                      <div key={idx} className="p-4 border-b hover:bg-slate-50 transition-colors last:border-b-0" style={{borderBottomColor: GES_COLORS.slate200}}>
                        <div className="flex items-start gap-4">
                          <div className="p-2 rounded-lg mt-1" style={{backgroundColor: GES_COLORS.slate100}}>
                            <ActivityIcon size={18} style={{color: GES_COLORS.slate600}} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <h4 className="font-semibold text-sm" style={{color: GES_COLORS.darkNavy}}>{activity.title}</h4>
                                <p className="text-xs mt-0.5" style={{color: GES_COLORS.lightGray}}>{activity.description}</p>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {activity.priority && (
                                  <span className="text-xs font-semibold uppercase" style={{color: priorityColors[activity.priority]}}>
                                    {activity.priority}
                                  </span>
                                )}
                                <span className="text-xs font-medium px-2 py-1 rounded-full" style={getStatusStyle(activity.status)}>
                                  {activity.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions & Summary */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg border-2 p-6" style={{borderColor: GES_COLORS.slate200}}>
              <h3 className="font-bold mb-4" style={{color: GES_COLORS.darkNavy}}>Quick Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={() => { setFormType('email'); setShowForm(true); }}
                  className="w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  style={{backgroundColor: GES_COLORS.gold + '30', color: GES_COLORS.bronze}}
                >
                  <Plus size={16} /> New Email Response
                </button>
                <button
                  onClick={() => { setFormType('meeting'); setShowForm(true); }}
                  className="w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  style={{backgroundColor: GES_COLORS.lightBlue + '30', color: GES_COLORS.darkNavy}}
                >
                  <Plus size={16} /> New Meeting
                </button>
                <button
                  onClick={() => setActiveTab('sops')}
                  className="w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  style={{backgroundColor: GES_COLORS.slate100, color: GES_COLORS.darkNavy}}
                >
                  <FileText size={16} /> View SOPs
                </button>
              </div>
            </div>

            {/* Tasks Summary */}
            <div className="rounded-lg border-2 p-6" style={{borderColor: GES_COLORS.lightBlue, backgroundColor: GES_COLORS.slate50}}>
              <h3 className="font-bold mb-4" style={{color: GES_COLORS.darkNavy}}>Task Summary</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{color: GES_COLORS.slate700}}>In Progress</span>
                  <span className="font-bold text-lg" style={{color: GES_COLORS.lightGreen}}>{inProgressTasks}</span>
                </div>
                <div className="w-full rounded-full h-2" style={{backgroundColor: GES_COLORS.slate200}}>
                  <div 
                    className="h-2 rounded-full" 
                    style={{
                      width: `${projectTasks.length > 0 ? (inProgressTasks / projectTasks.length) * 100 : 0}%`,
                      backgroundColor: GES_COLORS.lightGreen
                    }}
                  ></div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm" style={{color: GES_COLORS.slate700}}>Pending</span>
                  <span className="font-bold text-lg" style={{color: GES_COLORS.gold}}>{pendingTasks}</span>
                </div>
              </div>
            </div>

            {/* Team Stats */}
            <div className="bg-white rounded-lg border-2 p-6" style={{borderColor: GES_COLORS.slate200}}>
              <h3 className="font-bold mb-4" style={{color: GES_COLORS.darkNavy}}>Team Engagement</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span style={{color: GES_COLORS.lightGray}}>SOP Comments</span>
                  <span className="font-semibold" style={{color: GES_COLORS.darkNavy}}>
                    {sops.reduce((acc, sop) => acc + sop.comments.length, 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{color: GES_COLORS.lightGray}}>Total Team Members</span>
                  <span className="font-semibold" style={{color: GES_COLORS.darkNavy}}>
                    {new Set([...sops.flatMap(s => s.comments.map(c => c.author)), ...meetingNotes.flatMap(m => m.attendees)]).size}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Email Response Component
  const EmailResponseSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold" style={{color: GES_COLORS.darkNavy}}>Email Response Generator</h2>
        <button
          onClick={() => { setFormType('email'); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
          style={{backgroundColor: GES_COLORS.bronze}}
        >
          <Plus size={18} /> New Response
        </button>
      </div>

      {emailResponses.length === 0 ? (
        <div className="text-center py-12 rounded-lg border-2" style={{backgroundColor: GES_COLORS.slate50, borderColor: GES_COLORS.slate200}}>
          <MessageSquare className="mx-auto mb-3" style={{color: GES_COLORS.lightGray}} size={32} />
          <p style={{color: GES_COLORS.lightGray}}>No email responses yet. Create one to get started!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {emailResponses.map(email => (
            <div key={email.id} className="bg-white border-2 rounded-lg p-6 hover:shadow-md transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold" style={{color: GES_COLORS.darkNavy}}>{email.clientName}</h3>
                  <p className="text-sm" style={{color: GES_COLORS.lightGray}}>{email.subject}</p>
                </div>
                <span className="px-3 py-1 text-xs font-medium rounded-full" style={{
                  backgroundColor: email.status === 'sent' ? '#d1fae5' : '#fef08a',
                  color: email.status === 'sent' ? '#10b981' : GES_COLORS.bronze
                }}>
                  {email.status}
                </span>
              </div>
              
              <div className="p-4 rounded-lg mb-4 border-l-4" style={{backgroundColor: GES_COLORS.slate50, borderLeftColor: GES_COLORS.bronze}}>
                <p className="text-sm font-medium mb-2" style={{color: GES_COLORS.darkNavy}}>Client Message:</p>
                <p style={{color: GES_COLORS.slate700}}>{email.clientEmail}</p>
              </div>

              <div className="p-4 rounded-lg border-2 mb-4" style={{backgroundColor: GES_COLORS.white, borderColor: GES_COLORS.slate200}}>
                <p className="text-sm font-medium mb-2" style={{color: GES_COLORS.darkNavy}}>Your Response:</p>
                <p style={{color: GES_COLORS.slate700}}>{email.response}</p>
              </div>

              <div className="flex items-center justify-between text-sm" style={{color: GES_COLORS.lightGray}}>
                <span>{email.timestamp}</span>
                <div className="flex gap-3">
                  <button className="flex items-center gap-1 px-3 py-1 rounded transition-colors" style={{color: GES_COLORS.bronze}}>
                    <Send size={16} /> Send
                  </button>
                  <button className="flex items-center gap-1 px-3 py-1 rounded transition-colors" style={{color: GES_COLORS.lightBlue}}>
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Meeting Notes Component
  const MeetingNotesSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold" style={{color: GES_COLORS.darkNavy}}>Meeting Notes & Project Board</h2>
        <button
          onClick={() => { setFormType('meeting'); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
          style={{backgroundColor: GES_COLORS.lightBlue}}
        >
          <Plus size={18} /> New Meeting
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Meeting Notes */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-lg font-semibold" style={{color: GES_COLORS.darkNavy}}>Recent Meetings</h3>
          {meetingNotes.length === 0 ? (
            <div className="text-center py-8 rounded-lg border-2" style={{backgroundColor: GES_COLORS.slate50, borderColor: GES_COLORS.slate200}}>
              <Calendar className="mx-auto mb-2" style={{color: GES_COLORS.lightGray}} size={24} />
              <p className="text-sm" style={{color: GES_COLORS.lightGray}}>No meetings yet</p>
            </div>
          ) : (
            meetingNotes.map(meeting => (
              <div key={meeting.id} className="bg-white border-2 rounded-lg p-4 hover:shadow-md transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
                <h4 className="font-semibold text-sm mb-1" style={{color: GES_COLORS.darkNavy}}>{meeting.title}</h4>
                <p className="text-xs mb-3" style={{color: GES_COLORS.lightGray}}>{meeting.date}</p>
                <p className="text-sm line-clamp-3" style={{color: GES_COLORS.slate700}}>{meeting.summary}</p>
                <div className="mt-3 pt-3 border-t-2" style={{borderTopColor: GES_COLORS.slate200}}>
                  <p className="text-xs" style={{color: GES_COLORS.lightGray}}>Attendees: {meeting.attendees.join(', ')}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Project Board */}
        <div className="lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4" style={{color: GES_COLORS.darkNavy}}>Project Tasks</h3>
          <div className="space-y-3">
            {projectTasks.map(task => (
              <div key={task.id} className="bg-white border-2 rounded-lg p-4 flex items-start gap-4 hover:shadow-md transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
                <div className="w-2 h-16 rounded-full" style={{
                  backgroundColor: task.priority === 'high' ? GES_COLORS.bronze :
                    task.priority === 'medium' ? GES_COLORS.gold :
                    GES_COLORS.lightGreen
                }}></div>
                <div className="flex-1">
                  <h4 className="font-semibold" style={{color: GES_COLORS.darkNavy}}>{task.title}</h4>
                  <div className="flex items-center gap-3 mt-2 text-xs" style={{color: GES_COLORS.lightGray}}>
                    <span className="px-2 py-1 rounded-full" style={{
                      backgroundColor: task.status === 'in-progress' ? GES_COLORS.lightBlue + '30' : GES_COLORS.slate100,
                      color: task.status === 'in-progress' ? GES_COLORS.darkNavy : GES_COLORS.slate700
                    }}>
                      {task.status}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {task.dueDate}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // SOP Component
  const SOPSection = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold" style={{color: GES_COLORS.darkNavy}}>Standard Operating Procedures</h2>
      
      {sops.length === 0 ? (
        <div className="text-center py-12 rounded-lg border-2" style={{backgroundColor: GES_COLORS.slate50, borderColor: GES_COLORS.slate200}}>
          <FileText className="mx-auto mb-3" style={{color: GES_COLORS.lightGray}} size={32} />
          <p style={{color: GES_COLORS.lightGray}}>No SOPs available yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sops.map(sop => (
            <SOPCard key={sop.id} sop={sop} onComment={handleSOPComment} />
          ))}
        </div>
      )}
    </div>
  );

  const SOPCard = ({ sop, onComment }) => {
    const [showCommentForm, setShowCommentForm] = useState(false);
    const [commentText, setCommentText] = useState('');

    const handleSubmitComment = () => {
      if (commentText.trim()) {
        onComment(sop.id, commentText);
        setCommentText('');
        setShowCommentForm(false);
      }
    };

    return (
      <div className="bg-white border-2 rounded-lg overflow-hidden hover:shadow-md transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
        <div className="p-6 border-b-2" style={{borderBottomColor: GES_COLORS.slate200, backgroundColor: GES_COLORS.slate50}}>
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-lg font-semibold" style={{color: GES_COLORS.darkNavy}}>{sop.title}</h3>
            <span className="px-3 py-1 text-xs font-medium rounded-full" style={{backgroundColor: GES_COLORS.gold + '40', color: GES_COLORS.darkNavy}}>
              {sop.category}
            </span>
          </div>
          <p className="text-sm" style={{color: GES_COLORS.lightGray}}>Updated {sop.lastUpdated}</p>
        </div>

        <div className="p-6">
          <p className="mb-6" style={{color: GES_COLORS.slate700}}>{sop.content}</p>

          <div className="space-y-4 border-t-2 pt-4" style={{borderTopColor: GES_COLORS.slate200}}>
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm" style={{color: GES_COLORS.darkNavy}}>Comments ({sop.comments.length})</h4>
              <button
                onClick={() => setShowCommentForm(!showCommentForm)}
                className="text-sm font-medium"
                style={{color: GES_COLORS.bronze}}
              >
                {showCommentForm ? 'Cancel' : 'Add Comment'}
              </button>
            </div>

            {showCommentForm && (
              <div className="p-4 rounded-lg" style={{backgroundColor: GES_COLORS.slate50}}>
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share your feedback or suggestions..."
                  className="w-full px-3 py-2 border-2 rounded-lg text-sm resize-none focus:outline-none"
                  style={{borderColor: GES_COLORS.lightBlue}}
                  rows="3"
                />
                <button
                  onClick={handleSubmitComment}
                  className="mt-2 px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity text-sm font-medium"
                  style={{backgroundColor: GES_COLORS.bronze}}
                >
                  Post Comment
                </button>
              </div>
            )}

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {sop.comments.map(comment => (
                <div key={comment.id} className="p-4 rounded-lg" style={{backgroundColor: GES_COLORS.slate50}}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-semibold" style={{backgroundColor: GES_COLORS.lightBlue}}>
                        {comment.author[0]}
                      </div>
                      <div>
                        <p className="font-medium text-sm" style={{color: GES_COLORS.darkNavy}}>{comment.author}</p>
                        <p className="text-xs" style={{color: GES_COLORS.lightGray}}>{comment.timestamp}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm" style={{color: GES_COLORS.slate700}}>{comment.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Form Component
  const FormModal = () => {
    const [formData, setFormData] = useState({});

    const handleEmailFormSubmit = () => {
      handleGenerateEmailResponse(formData);
    };

    const handleMeetingFormSubmit = () => {
      handleGenerateMeetingSummary(formData);
    };

    const inputClasses = "w-full px-3 py-2 border-2 rounded-lg text-sm resize-none focus:outline-none";

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
          <div className="sticky top-0 bg-white border-b-2 p-6 flex items-center justify-between" style={{borderBottomColor: GES_COLORS.slate200}}>
            <h2 className="text-xl font-bold" style={{color: GES_COLORS.darkNavy}}>
              {formType === 'email' ? 'Generate Email Response' : 'Create Meeting Notes'}
            </h2>
            <button
              onClick={() => { setShowForm(false); setFormType(''); }}
              style={{color: GES_COLORS.lightGray}}
            >
              <X size={24} />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {formType === 'email' ? (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Client Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Acme Corporation"
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    onChange={(e) => setFormData({...formData, clientName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Email Subject</label>
                  <input
                    type="text"
                    placeholder="e.g., Project Update Request"
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Client Email</label>
                  <textarea
                    placeholder="Paste the client's email message here..."
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    rows="3"
                    onChange={(e) => setFormData({...formData, clientEmail: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Relevant Company Documents/Info</label>
                  <textarea
                    placeholder="Paste relevant company info, previous communications, or documents..."
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    rows="3"
                    onChange={(e) => setFormData({...formData, documents: e.target.value})}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Meeting Title</label>
                  <input
                    type="text"
                    placeholder="e.g., Q1 Planning Session"
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    onChange={(e) => setFormData({...formData, meetingTitle: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Attendees</label>
                  <input
                    type="text"
                    placeholder="e.g., John, Sarah, Mike (comma separated)"
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    onChange={(e) => setFormData({...formData, attendees: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{color: GES_COLORS.darkNavy}}>Meeting Notes</label>
                  <textarea
                    placeholder="Paste your raw meeting notes here..."
                    className={inputClasses}
                    style={{borderColor: GES_COLORS.lightBlue}}
                    rows="4"
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    onChange={(e) => setFormData({...formData, createTasks: e.target.checked})}
                    className="rounded"
                  />
                  <span style={{color: GES_COLORS.slate700}}>Auto-create project tasks from this meeting</span>
                </label>
              </>
            )}

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => { setShowForm(false); setFormType(''); }}
                className="flex-1 px-4 py-2 border-2 rounded-lg hover:opacity-80 transition-opacity font-medium"
                style={{borderColor: GES_COLORS.slate200, color: GES_COLORS.darkNavy}}
              >
                Cancel
              </button>
              <button
                onClick={formType === 'email' ? handleEmailFormSubmit : handleMeetingFormSubmit}
                disabled={loading}
                className="flex-1 px-4 py-2 text-white rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity font-medium flex items-center justify-center gap-2"
                style={{backgroundColor: GES_COLORS.bronze}}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Zap size={16} /> Generate with AI
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Admin Panel Component
  const AdminPanel = () => (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold mb-2" style={{color: GES_COLORS.darkNavy}}>Admin Settings</h2>
        <p style={{color: GES_COLORS.lightGray}}>Manage system configuration and access control</p>
      </div>

      {/* Access Control Section */}
      <div className="bg-white border-2 rounded-lg p-6" style={{borderColor: GES_COLORS.slate200}}>
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2" style={{color: GES_COLORS.darkNavy}}>
          🔐 Access Control
        </h3>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2" style={{color: GES_COLORS.darkNavy}}>
              Team Member Password
            </label>
            <p className="text-sm mb-3" style={{color: GES_COLORS.lightGray}}>
              Current password allows team members to access the workspace. Change this to require all members to use a new password.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="Enter new team member password"
                className="flex-1 px-4 py-2 border-2 rounded-lg text-sm focus:outline-none"
                style={{borderColor: GES_COLORS.lightBlue}}
              />
              <button
                className="px-6 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                style={{backgroundColor: GES_COLORS.bronze}}
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* System Info Section */}
      <div className="bg-white border-2 rounded-lg p-6" style={{borderColor: GES_COLORS.slate200}}>
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2" style={{color: GES_COLORS.darkNavy}}>
          ℹ️ System Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm font-medium" style={{color: GES_COLORS.lightGray}}>Active Users</p>
            <p className="text-3xl font-bold mt-1" style={{color: GES_COLORS.darkNavy}}>2</p>
            <p className="text-xs mt-2" style={{color: GES_COLORS.lightGray}}>1 admin, 1 team member</p>
          </div>
          <div>
            <p className="text-sm font-medium" style={{color: GES_COLORS.lightGray}}>Workspace Version</p>
            <p className="text-3xl font-bold mt-1" style={{color: GES_COLORS.darkNavy}}>1.0</p>
            <p className="text-xs mt-2" style={{color: GES_COLORS.lightGray}}>Latest version installed</p>
          </div>
          <div>
            <p className="text-sm font-medium" style={{color: GES_COLORS.lightGray}}>Total Data Items</p>
            <p className="text-3xl font-bold mt-1" style={{color: GES_COLORS.darkNavy}}>
              {emailResponses.length + meetingNotes.length + projectTasks.length + sops.length}
            </p>
            <p className="text-xs mt-2" style={{color: GES_COLORS.lightGray}}>Emails, meetings, tasks, SOPs</p>
          </div>
          <div>
            <p className="text-sm font-medium" style={{color: GES_COLORS.lightGray}}>Last Backup</p>
            <p className="text-3xl font-bold mt-1" style={{color: GES_COLORS.darkNavy}}>Today</p>
            <p className="text-xs mt-2" style={{color: GES_COLORS.lightGray}}>Auto-backup enabled</p>
          </div>
        </div>
      </div>

      {/* Admin Actions Section */}
      <div className="bg-white border-2 rounded-lg p-6" style={{borderColor: GES_COLORS.slate200}}>
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2" style={{color: GES_COLORS.darkNavy}}>
          ⚙️ Admin Actions
        </h3>

        <div className="space-y-3">
          <button
            className="w-full px-4 py-3 border-2 rounded-lg text-left font-medium transition-colors hover:opacity-80"
            style={{borderColor: GES_COLORS.lightBlue, color: GES_COLORS.darkNavy}}
          >
            📊 Export All Data
          </button>
          <button
            className="w-full px-4 py-3 border-2 rounded-lg text-left font-medium transition-colors hover:opacity-80"
            style={{borderColor: GES_COLORS.lightGreen, color: GES_COLORS.darkNavy}}
          >
            🔄 Reset Workspace Data
          </button>
          <button
            className="w-full px-4 py-3 border-2 rounded-lg text-left font-medium transition-colors hover:opacity-80"
            style={{borderColor: GES_COLORS.gold, color: GES_COLORS.darkNavy}}
          >
            📝 View Activity Logs
          </button>
        </div>
      </div>

      {/* Security Notice */}
      <div className="bg-white border-2 rounded-lg p-6" style={{borderColor: GES_COLORS.bronze, backgroundColor: GES_COLORS.slate50}}>
        <p className="text-sm font-medium mb-2" style={{color: GES_COLORS.darkNavy}}>🛡️ Security Notice</p>
        <p className="text-sm" style={{color: GES_COLORS.lightGray}}>
          You are the system administrator with full access to all features and configurations. Only change passwords and settings when necessary. 
          Make sure team members use secure passwords to protect workspace data.
        </p>
      </div>
    </div>
  );

  // Login Screen Component
  const LoginScreen = () => (
    <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundColor: GES_COLORS.slate50}}>
      <div className="max-w-md w-full">
        {/* Logo and Title */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-lg flex items-center justify-center text-white font-bold text-2xl" style={{backgroundColor: GES_COLORS.darkNavy}}>
            GES
          </div>
          <h1 className="text-3xl font-bold mb-2" style={{color: GES_COLORS.darkNavy}}>GES Integrations</h1>
          <p style={{color: GES_COLORS.lightGray}}>Team Space Access</p>
        </div>

        {/* Role Selection Cards */}
        <div className="space-y-4">
          {/* Admin Login Card */}
          <div className="bg-white border-2 rounded-lg p-6 hover:shadow-lg transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
            <h2 className="text-lg font-bold mb-1" style={{color: GES_COLORS.darkNavy}}>System Administrator</h2>
            <p className="text-sm mb-4" style={{color: GES_COLORS.lightGray}}>Full access to settings & configurations</p>
            
            <div className="space-y-3">
              <input
                type="password"
                placeholder="Enter admin password"
                value={adminLoginAttempt}
                onChange={(e) => {
                  setAdminLoginAttempt(e.target.value);
                  setAdminError('');
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
                className="w-full px-4 py-2 border-2 rounded-lg text-sm focus:outline-none"
                style={{borderColor: GES_COLORS.lightBlue}}
              />
              {adminError && <p className="text-sm" style={{color: GES_COLORS.bronze}}>{adminError}</p>}
              <button
                onClick={handleAdminLogin}
                className="w-full px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                style={{backgroundColor: GES_COLORS.darkNavy}}
              >
                Login as Admin
              </button>
            </div>
          </div>

          {/* Team Member Login Card */}
          <div className="bg-white border-2 rounded-lg p-6 hover:shadow-lg transition-shadow" style={{borderColor: GES_COLORS.slate200}}>
            <h2 className="text-lg font-bold mb-1" style={{color: GES_COLORS.darkNavy}}>Team Member</h2>
            <p className="text-sm mb-4" style={{color: GES_COLORS.lightGray}}>Access workspace features</p>
            
            <div className="space-y-3">
              <input
                type="password"
                placeholder="Enter member password"
                value={memberLoginAttempt}
                onChange={(e) => {
                  setMemberLoginAttempt(e.target.value);
                  setMemberError('');
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleMemberLogin()}
                className="w-full px-4 py-2 border-2 rounded-lg text-sm focus:outline-none"
                style={{borderColor: GES_COLORS.lightBlue}}
              />
              {memberError && <p className="text-sm" style={{color: GES_COLORS.bronze}}>{memberError}</p>}
              <button
                onClick={handleMemberLogin}
                className="w-full px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                style={{backgroundColor: GES_COLORS.lightBlue}}
              >
                Login as Team Member
              </button>
            </div>
          </div>
        </div>

        {/* Default Passwords Info */}
        <div className="mt-8 p-4 rounded-lg border-2" style={{backgroundColor: GES_COLORS.slate50, borderColor: GES_COLORS.gold}}>
          <p className="text-xs font-medium mb-2" style={{color: GES_COLORS.darkNavy}}>📝 Default Passwords:</p>
          <p className="text-xs mb-1" style={{color: GES_COLORS.lightGray}}>Admin: <span style={{color: GES_COLORS.bronze}}>admin123</span></p>
          <p className="text-xs" style={{color: GES_COLORS.lightGray}}>Member: <span style={{color: GES_COLORS.bronze}}>member123</span></p>
          <p className="text-xs mt-3 font-medium" style={{color: GES_COLORS.bronze}}>⚠️ Admin should change these immediately!</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {authState === 'login' && <LoginScreen />}
      {authState !== 'login' && (
        <div className="min-h-screen" style={{backgroundColor: GES_COLORS.slate50}}>
          {/* Header */}
          <header className="bg-white border-b-4" style={{borderBottomColor: GES_COLORS.bronze}} >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg" style={{backgroundColor: GES_COLORS.darkNavy}}>
                GES
              </div>
              <div>
                <h1 className="text-2xl font-bold" style={{color: GES_COLORS.darkNavy}}>GES Integrations</h1>
                <p className="text-xs" style={{color: GES_COLORS.lightGray}}>Team Space</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium" style={{color: GES_COLORS.darkNavy}}>
                  {authState === 'admin' ? '👤 System Admin' : '👥 Team Member'}
                </p>
                <button
                  onClick={handleLogout}
                  className="text-xs font-medium transition-colors"
                  style={{color: GES_COLORS.bronze}}
                  onMouseEnter={(e) => e.target.style.opacity = '0.7'}
                  onMouseLeave={(e) => e.target.style.opacity = '1'}
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Navigation Tabs */}
        <div className="bg-white border-b" style={{borderBottomColor: GES_COLORS.slate200}}>
          <div className="max-w-7xl mx-auto px-6">
            <nav className="flex gap-1 items-center justify-between">
              <div className="flex gap-1">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: Activity, role: 'both' },
                  { id: 'email', label: 'Email Responses', icon: MessageSquare, role: 'both' },
                  { id: 'meetings', label: 'Meetings & Tasks', icon: Calendar, role: 'both' },
                  { id: 'sops', label: 'SOPs', icon: FileText, role: 'both' },
                  ...(authState === 'admin' ? [{ id: 'admin', label: 'Admin Settings', icon: MessageSquare, role: 'admin' }] : [])
                ].map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-6 py-4 border-b-2 font-medium transition-colors flex items-center gap-2 ${
                        activeTab === tab.id
                          ? 'border-2'
                          : 'border-transparent'
                      }`}
                      style={{
                        color: activeTab === tab.id ? GES_COLORS.bronze : GES_COLORS.slate600,
                        borderBottomColor: activeTab === tab.id ? GES_COLORS.bronze : 'transparent'
                      }}
                    >
                      <Icon size={18} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'dashboard' && <DashboardSection />}
        {activeTab === 'email' && <EmailResponseSection />}
        {activeTab === 'meetings' && <MeetingNotesSection />}
        {activeTab === 'sops' && <SOPSection />}
        {activeTab === 'admin' && authState === 'admin' && <AdminPanel />}
      </main>

      {/* Modal */}
      {showForm && <FormModal />}
        </div>
      )}
    </>
  );
}
