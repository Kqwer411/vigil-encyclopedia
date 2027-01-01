/* 沟通工具数据（先工具后内容，2027-01-02）：此处全部留空，内容构思好后再填。
   架构（详见设计稿《守灵夜工具架构-为什么存在》）：
   - 站内公共层（百科账号）：用户页、条目讨论、社区讨论 board、站内私信 pm。
   - 站外私人层：邮箱 mail，独立服务，独立账号密码，百科搜索不直达，
     入口只有编者在用户页自愿公开的地址蓝链。
   - 站外小圈层：群聊 chat，独立应用，仅群成员，百科无入口。
   填法：
   mail.serviceName：邮件服务品牌名（待定）；mail.account/password：邮箱账号密码；
     folders 四个文件夹，每封 {from,to,subject,at,body}。
   board.threads：社区讨论主题 {id,category,title,author,at,body,
     replies:[{author,at,body}]}。category 取 站务公告/编者求助/规则商议/志愿者。
     公开永久存档可搜索；访客只读，注册用户发帖，显示用户ID。
   chat.serviceName：聊天应用品牌名（待定）；chat.account/password：成员账号；
     rooms 群组 {id,name,members:[],pinned,messages:[{from,at,text}]}。仅成员可见。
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
  chat: { serviceName: "", account: "", password: "", rooms: [] },
  pm: { contacts: [] }
};
