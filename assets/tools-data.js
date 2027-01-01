/* 沟通工具数据（先工具后内容，2027-01-02）：此处全部留空，内容构思好后再填。
   填法：
   mail.account / mail.password：邮箱账号与密码；folders 四个文件夹，
     每封 {from,to,subject,at,body}。
   board.threads：留言主题 {id,title,author,at,body,replies:[{author,at,body}]}。
   chat.rooms：群聊房间 {id,name,members:[],pinned,messages:[{from,at,text}]}。
   pm.contacts：私信联系人 {id,name,role,lastActive,
     history:[{from:"them"|"me",at,text}],choices:[{text,reply}]}。
     choices 为预设点选，无自由输入；reply 可为空字符串（不回）。 */
window.VIGIL_TOOLS = {
  mail: {
    serviceName: "",
    account: "",
    password: "",
    folders: { inbox: [], sent: [], drafts: [], trash: [] }
  },
  board: { threads: [] },
  chat: { rooms: [] },
  pm: { contacts: [] }
};
