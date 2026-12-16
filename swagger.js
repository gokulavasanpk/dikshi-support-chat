const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Dikshi Technologies — 1-on-1 Support Chat API',
    version: '1.0.0',
    description:
      'REST API for customer & support team authentication, profile management, media uploads, 1-on-1 chat history, and team assignment.\n\n' +
      '**Real-Time Socket.IO Events** (connect with `{ auth: { token } }`):\n' +
      '- Customer: `user:send_message`, `user:typing`, `user:mark_read`, `message:delete_everyone`\n' +
      '- Admin: `admin:send_message`, `admin:typing`, `admin:mark_read`, `message:delete_everyone`',
  },
  servers: [
    { url: '/', description: 'Current Server' },
    { url: 'https://dikshi-support-chat.onrender.com', description: 'Live Render Server' },
    { url: 'http://localhost:3000', description: 'Local Development Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  tags: [
    { name: 'System', description: 'Health check' },
    { name: 'Auth', description: 'Customer & Admin authentication' },
    { name: 'Profile', description: 'Customer & Admin profile updates' },
    { name: 'Customer Chat', description: 'Customer messages & uploads' },
    { name: 'Admin Inbox', description: 'Service team conversations, assignments & team members' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Server health & mail/login mode status',
        responses: {
          200: { description: 'OK' },
        },
      },
    },
    '/api/auth/request-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Customer sign in (instant login or sends 6-digit OTP email)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'shopName', 'phone', 'email'],
                properties: {
                  name: { type: 'string', example: 'Rahul Sharma' },
                  shopName: { type: 'string', example: 'Sharma Electronics' },
                  phone: { type: 'string', example: '9876543210' },
                  email: { type: 'string', example: 'rahul@shop.com' },
                  location: { type: 'string', example: 'Chennai, TN' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Returns JWT token (instant mode) or OTP status' },
          400: { description: 'Validation error' },
        },
      },
    },
    '/api/auth/verify-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Verify 6-digit email OTP (when INSTANT_EMAIL_LOGIN=false)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'code'],
                properties: {
                  email: { type: 'string', example: 'rahul@shop.com' },
                  code: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Verified — returns JWT token and user' },
          400: { description: 'Invalid or expired OTP' },
        },
      },
    },
    '/api/auth/quick-resume': {
      post: {
        tags: ['Auth'],
        summary: '1-click sign-in for returning verified customer after Sign Out',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'phone'],
                properties: {
                  email: { type: 'string', example: 'rahul@shop.com' },
                  phone: { type: 'string', example: '9876543210' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Returns JWT token and user' },
          404: { description: 'Account not found' },
        },
      },
    },
    '/api/auth/admin-login': {
      post: {
        tags: ['Auth'],
        summary: 'Admin (Service Team) login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'gokulavasanpk.dikshi@gmail.com' },
                  password: { type: 'string', example: '********' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Returns admin JWT token and profile' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user or admin profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Current user or admin info' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/profile': {
      put: {
        tags: ['Profile'],
        summary: 'Update customer profile',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  shopName: { type: 'string' },
                  phone: { type: 'string' },
                  email: { type: 'string' },
                  location: { type: 'string' },
                  avatarUrl: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated profile and refreshed token' },
        },
      },
    },
    '/api/admin/profile': {
      put: {
        tags: ['Profile'],
        summary: 'Update admin display name, email, password, or avatar',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string' },
                  password: { type: 'string' },
                  avatarUrl: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated admin profile' },
        },
      },
    },
    '/api/upload': {
      post: {
        tags: ['Customer Chat'],
        summary: 'Upload image, audio, or document attachment (max 25MB)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Returns file_url, msg_type, file_name, file_mime' },
        },
      },
    },
    '/api/messages': {
      get: {
        tags: ['Customer Chat'],
        summary: 'Get authenticated customer 1-on-1 chat history',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Customer profile, messages array, and adminOnline status' },
        },
      },
    },
    '/api/admin/conversations': {
      get: {
        tags: ['Admin Inbox'],
        summary: 'List all customer conversations for Service Team',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of conversations with unread counts and online status' },
        },
      },
    },
    '/api/admin/conversations/{userId}/messages': {
      get: {
        tags: ['Admin Inbox'],
        summary: 'Get 1-on-1 messages for a specific customer and mark as read',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Customer info and messages' },
          404: { description: 'User not found' },
        },
      },
    },
    '/api/admin/conversations/{userId}': {
      delete: {
        tags: ['Admin Inbox'],
        summary: 'Delete a customer conversation and its uploaded media',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Deleted' },
          404: { description: 'Conversation not found' },
        },
      },
    },
    '/api/admin/conversations/{userId}/assign': {
      put: {
        tags: ['Admin Inbox'],
        summary: 'Assign a customer chat to a Service Team member',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  assignedTo: { type: 'string', example: 'Member 1' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated assignment' },
        },
      },
    },
    '/api/admin/conversations/{userId}/status': {
      put: {
        tags: ['Admin Inbox'],
        summary: 'Update conversation status (open, pending, resolved)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { type: 'string', enum: ['open', 'pending', 'resolved'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated status' },
        },
      },
    },
    '/api/admin/activity': {
      get: {
        tags: ['Admin Inbox'],
        summary: 'Get chronological timeline activity logs (assignments, status changes, replies)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'query', required: false, schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Activity logs array' } },
      },
    },
    '/api/admin/team-members': {
      get: {
        tags: ['Admin Inbox'],
        summary: 'List all Service Team members',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Team members list' } },
      },
      post: {
        tags: ['Admin Inbox'],
        summary: 'Add a new Service Team member',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: { name: { type: 'string', example: 'Karthik' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated team members list' } },
      },
    },
    '/api/admin/team-members/{memberId}': {
      delete: {
        tags: ['Admin Inbox'],
        summary: 'Remove a Service Team member (blocked if in use)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'memberId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Member removed' },
          400: { description: 'Member is in use or not found' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
