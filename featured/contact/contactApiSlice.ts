import { apiSlice } from "../api/apiSlice";

import type {
  Contact,
  ContactDetail,
  ContactListMeta,
  ContactListQuery,
  ContactListResult,
  ContactStatsData,
  ContactUpdatePayload,
} from "@/components/modules/contact";

// Website contact messages, at `/contacts` (mounted under the
// NEXT_PUBLIC_BACKEND_URL `/api/v1` base). The public form POSTs there too;
// everything here is the admin side. Every response is wrapped in the
// standard envelope, so each endpoint unwraps it.

const EMPTY_META: ContactListMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPage: 1,
};

interface Envelope<T> {
  status?: boolean;
  statusCode?: number;
  message?: string;
  meta?: ContactListMeta;
  data?: T;
}

/** Drops empty values so the URL never carries `?searchTerm=&status=`. */
function buildQueryString(params: ContactListQuery = {}): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });

  const query = search.toString();
  return query ? `?${query}` : "";
}

const contactApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET : paginated list. Search, status filter and paging are server-side.
    getContacts: builder.query({
      query: (params: ContactListQuery = {}) => ({
        url: `/contacts${buildQueryString(params)}`,
      }),
      transformResponse: (
        response: Envelope<Contact[]>,
      ): ContactListResult => ({
        contacts: response?.data ?? [],
        meta: response?.meta ?? EMPTY_META,
      }),
      providesTags: ["contacts"],
    }),

    // GET : headline counts for the stat cards.
    getContactStats: builder.query({
      query: () => ({ url: "/contacts/stats" }),
      transformResponse: (response: Envelope<ContactStatsData>) =>
        response?.data,
      providesTags: ["contacts"],
    }),

    // GET : one message in full. Opening a `new` one marks it read on the
    // server, so the list and the cards are refetched behind it.
    getContact: builder.query({
      query: (id: string) => ({ url: `/contacts/${id}` }),
      transformResponse: (response: Envelope<ContactDetail>) => response?.data,
      providesTags: (result, error, id) => [{ type: "contact" as const, id }],
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(contactApiSlice.util.invalidateTags(["contacts"]));
        } catch {
          // The drawer shows the error itself.
        }
      },
    }),

    // PATCH : status and/or private note.
    updateContact: builder.mutation({
      query: ({ id, data }: { id: string; data: ContactUpdatePayload }) => ({
        url: `/contacts/${id}`,
        method: "PATCH",
        body: data,
      }),
      transformResponse: (response: Envelope<ContactDetail>) => response?.data,
      invalidatesTags: (result, error, { id }) => [
        "contacts",
        { type: "contact" as const, id },
      ],
    }),

    // POST : email an answer to the visitor. A failed send is still recorded
    // on the message, so refresh either way.
    replyContact: builder.mutation({
      query: ({ id, message }: { id: string; message: string }) => ({
        url: `/contacts/${id}/reply`,
        method: "POST",
        body: { message },
      }),
      transformResponse: (response: Envelope<ContactDetail>) => response?.data,
      invalidatesTags: (result, error, { id }) => [
        "contacts",
        { type: "contact" as const, id },
      ],
    }),

    // DELETE : soft delete.
    deleteContact: builder.mutation({
      query: (id: string) => ({ url: `/contacts/${id}`, method: "DELETE" }),
      invalidatesTags: ["contacts"],
    }),
  }),
});

export const {
  useGetContactsQuery,
  useGetContactStatsQuery,
  useGetContactQuery,
  useUpdateContactMutation,
  useReplyContactMutation,
  useDeleteContactMutation,
} = contactApiSlice;
