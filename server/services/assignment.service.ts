import { db } from '../config/database.js';
import { User, Conversation } from '../types/index.js';

export class AssignmentService {
  public static assignNextAgent(category?: string): User | null {
    const users = db.get('users');
    const settings = db.get('system_settings');
    const strategy = settings.assignment_strategy || 'least_active';

    // Eligible agents: support_agent or support_manager who are online or away (not offline or busy)
    const eligible = users.filter((u) => u.role !== 'viewer' && (u.status === 'online' || u.status === 'away'));
    if (eligible.length === 0) {
      // Fallback to any online user
      const anyOnline = users.filter((u) => u.status === 'online');
      if (anyOnline.length > 0) return anyOnline[0];
      return users[0] || null;
    }

    if (strategy === 'least_active') {
      // Pick agent with lowest active_conversations
      eligible.sort((a, b) => (a.active_conversations || 0) - (b.active_conversations || 0));
      return eligible[0];
    }

    if (strategy === 'skill_based' && category) {
      // Match by department or skill
      const categoryLower = category.toLowerCase();
      const matched = eligible.find((u) => {
        const dept = (u.department || '').toLowerCase();
        if (categoryLower.includes('tech') || categoryLower.includes('api')) return dept.includes('tech') || dept.includes('api');
        if (categoryLower.includes('bill') || categoryLower.includes('order')) return dept.includes('bill') || dept.includes('care');
        return dept.includes('care') || dept.includes('support');
      });
      if (matched) return matched;
    }

    // Default round-robin
    const conversations = db.get('conversations');
    const assignedCount = conversations.length;
    return eligible[assignedCount % eligible.length];
  }
}
